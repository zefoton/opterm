use std::collections::HashMap;
use std::process::Stdio;
use std::sync::Arc;
use std::time::Instant;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::{broadcast, RwLock};
use anyhow::Result;
use tauri::{AppHandle, Emitter};

use crate::models::{DnsRecordResult, PingPacketResult, PortScanResult, TracerouteHopResult};

pub struct NetToolsManager {
    app_handle: AppHandle,
    active_pings: Arc<RwLock<HashMap<String, broadcast::Sender<()>>>>,
    active_traceroutes: Arc<RwLock<HashMap<String, broadcast::Sender<()>>>>,
}

impl NetToolsManager {
    pub fn new(app_handle: AppHandle) -> Self {
        Self {
            app_handle,
            active_pings: Arc::new(RwLock::new(HashMap::new())),
            active_traceroutes: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn start_ping(&self, session_id: String, host: String, continuous: bool) -> Result<()> {
        let (cancel_tx, mut cancel_rx) = broadcast::channel::<()>(1);
        {
            let mut lock = self.active_pings.write().await;
            lock.insert(session_id.clone(), cancel_tx);
        }

        let app_handle = self.app_handle.clone();
        let session_id_clone = session_id.clone();
        let host_clone = host.clone();

        tokio::spawn(async move {
            let max_count = if continuous { 9999 } else { 4 };
            let mut seq = 0;

            for _ in 0..max_count {
                if cancel_rx.try_recv().is_ok() {
                    break;
                }

                seq += 1;
                let start = Instant::now();

                // Run real single-packet ping via OS
                #[cfg(target_os = "windows")]
                let mut cmd = {
                    let mut c = Command::new("ping");
                    c.args(["-n", "1", "-w", "1000", &host_clone]);
                    c.creation_flags(0x08000000);
                    c
                };

                #[cfg(not(target_os = "windows"))]
                let mut cmd = Command::new("ping");
                #[cfg(not(target_os = "windows"))]
                cmd.args(["-c", "1", "-W", "1", &host_clone]);

                cmd.stdout(Stdio::piped()).stderr(Stdio::piped());

                let result = match cmd.output().await {
                    Ok(output) => {
                        let stdout = String::from_utf8_lossy(&output.stdout);
                        let elapsed_ms = start.elapsed().as_secs_f64() * 1000.0;

                        // Parse latency from ping output
                        let mut rtt_ms = elapsed_ms;
                        let mut ttl = 64;
                        let mut status = "Success".to_string();

                        if output.status.success() {
                            for line in stdout.lines() {
                                let lower = line.to_lowercase();
                                if lower.contains("time=") || lower.contains("time<") {
                                    // Extract time=Xms
                                    if let Some(pos) = lower.find("time=") {
                                        let rest = &lower[pos + 5..];
                                        let num_str: String = rest.chars().take_while(|c| c.is_numeric() || *c == '.').collect();
                                        if let Ok(v) = num_str.parse::<f64>() {
                                            rtt_ms = v;
                                        }
                                    } else if lower.contains("time<1ms") {
                                        rtt_ms = 0.5;
                                    }

                                    if let Some(pos) = lower.find("ttl=") {
                                        let rest = &lower[pos + 4..];
                                        let num_str: String = rest.chars().take_while(|c| c.is_numeric()).collect();
                                        if let Ok(v) = num_str.parse::<u32>() {
                                            ttl = v;
                                        }
                                    }
                                }
                            }
                        } else {
                            status = if stdout.contains("timed out") || stdout.contains("100% packet loss") {
                                "Request timed out".to_string()
                            } else {
                                "Host unreachable".to_string()
                            };
                            rtt_ms = 0.0;
                        }

                        PingPacketResult {
                            host: host_clone.clone(),
                            seq,
                            rtt_ms,
                            ttl,
                            bytes: 32,
                            status,
                            timestamp: chrono::Utc::now().to_rfc3339(),
                        }
                    }
                    Err(e) => PingPacketResult {
                        host: host_clone.clone(),
                        seq,
                        rtt_ms: 0.0,
                        ttl: 0,
                        bytes: 0,
                        status: format!("Error: {}", e),
                        timestamp: chrono::Utc::now().to_rfc3339(),
                    },
                };

                let _ = app_handle.emit(&format!("net-ping-packet-{}", session_id_clone), result);

                // Wait 1 second between pings
                tokio::select! {
                    _ = tokio::time::sleep(tokio::time::Duration::from_millis(1000)) => {}
                    _ = cancel_rx.recv() => { break; }
                }
            }

            let _ = app_handle.emit(&format!("net-ping-done-{}", session_id_clone), ());
        });

        Ok(())
    }

    pub async fn stop_ping(&self, session_id: &str) -> Result<()> {
        let mut lock = self.active_pings.write().await;
        if let Some(tx) = lock.remove(session_id) {
            let _ = tx.send(());
        }
        Ok(())
    }

    pub async fn start_traceroute(&self, session_id: String, host: String) -> Result<()> {
        let (cancel_tx, mut cancel_rx) = broadcast::channel::<()>(1);
        {
            let mut lock = self.active_traceroutes.write().await;
            lock.insert(session_id.clone(), cancel_tx);
        }

        let app_handle = self.app_handle.clone();
        let session_id_clone = session_id.clone();
        let host_clone = host.clone();

        tokio::spawn(async move {
            #[cfg(target_os = "windows")]
            let mut child = {
                let mut cmd = Command::new("tracert");
                cmd.args(["-d", "-h", "20", &host_clone])
                    .stdout(Stdio::piped())
                    .stderr(Stdio::piped())
                    .creation_flags(0x08000000);
                match cmd.spawn() {
                    Ok(c) => c,
                    Err(_) => {
                        let _ = app_handle.emit(&format!("net-traceroute-done-{}", session_id_clone), ());
                        return;
                    }
                }
            };

            #[cfg(not(target_os = "windows"))]
            let mut child = match Command::new("traceroute")
                .args(["-m", "20", "-n", &host_clone])
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
            {
                Ok(c) => c,
                Err(_) => {
                    let _ = app_handle.emit(&format!("net-traceroute-done-{}", session_id_clone), ());
                    return;
                }
            };

            if let Some(stdout) = child.stdout.take() {
                let mut reader = BufReader::new(stdout).lines();

                loop {
                    tokio::select! {
                        _ = cancel_rx.recv() => {
                            let _ = child.kill().await;
                            break;
                        }
                        line_res = reader.next_line() => {
                            match line_res {
                                Ok(Some(line)) => {
                                    // Parse traceroute line format e.g. "  1    <1 ms    <1 ms    <1 ms  192.168.1.1"
                                    let trimmed = line.trim();
                                    let parts: Vec<&str> = trimmed.split_whitespace().collect();

                                    if let Some(first) = parts.first() {
                                        if let Ok(hop_num) = first.parse::<usize>() {
                                            let ip = parts.last().unwrap_or(&"*").to_string();
                                            let status = if ip == "*" { "Request timed out".to_string() } else { "Reached".to_string() };

                                            // Find latency
                                            let mut rtt = 1.0;
                                            for part in &parts {
                                                if let Ok(v) = part.replace("ms", "").replace("<", "").parse::<f64>() {
                                                    rtt = v;
                                                    break;
                                                }
                                            }

                                            let hop_result = TracerouteHopResult {
                                                hop: hop_num,
                                                ip,
                                                hostname: None,
                                                rtt_ms: rtt,
                                                status,
                                            };

                                            let _ = app_handle.emit(&format!("net-traceroute-hop-{}", session_id_clone), hop_result);
                                        }
                                    }
                                }
                                Ok(None) => break,
                                Err(_) => break,
                            }
                        }
                    }
                }
            }

            let _ = child.wait().await;
            let _ = app_handle.emit(&format!("net-traceroute-done-{}", session_id_clone), ());
        });

        Ok(())
    }

    pub async fn stop_traceroute(&self, session_id: &str) -> Result<()> {
        let mut lock = self.active_traceroutes.write().await;
        if let Some(tx) = lock.remove(session_id) {
            let _ = tx.send(());
        }
        Ok(())
    }

    pub async fn scan_ports(&self, host: String, ports: Vec<u16>) -> Vec<PortScanResult> {
        let mut tasks = Vec::new();

        for port in ports {
            let h = host.clone();
            tasks.push(tokio::spawn(async move {
                let start = Instant::now();
                let addr = format!("{}:{}", h, port);
                let timeout_duration = tokio::time::Duration::from_millis(1500);

                let open = match tokio::time::timeout(timeout_duration, tokio::net::TcpStream::connect(&addr)).await {
                    Ok(Ok(_stream)) => true,
                    _ => false,
                };

                let latency_ms = if open {
                    start.elapsed().as_secs_f64() * 1000.0
                } else {
                    0.0
                };

                let service = match port {
                    21 => "FTP",
                    22 => "SSH",
                    23 => "Telnet",
                    25 => "SMTP",
                    53 => "DNS",
                    80 => "HTTP",
                    110 => "POP3",
                    143 => "IMAP",
                    443 => "HTTPS",
                    3306 => "MySQL",
                    5432 => "PostgreSQL",
                    6379 => "Redis",
                    8080 => "HTTP-Alt",
                    8443 => "HTTPS-Alt",
                    27017 => "MongoDB",
                    _ => "Custom",
                }.to_string();

                PortScanResult {
                    port,
                    open,
                    latency_ms,
                    service,
                }
            }));
        }

        let mut results = Vec::new();
        for task in tasks {
            if let Ok(res) = task.await {
                results.push(res);
            }
        }

        results.sort_by_key(|r| r.port);
        results
    }

    pub async fn lookup_dns(&self, host: String, record_types: Vec<String>) -> Vec<DnsRecordResult> {
        let mut results = Vec::new();
        let clean_host = host
            .trim()
            .trim_start_matches("https://")
            .trim_start_matches("http://")
            .split('/')
            .next()
            .unwrap_or(host.trim())
            .split(':')
            .next()
            .unwrap_or(host.trim())
            .trim_end_matches('.')
            .to_string();

        if clean_host.is_empty() {
            return results;
        }

        for r_type in record_types {
            let norm_type = r_type.trim().to_uppercase();
            if norm_type.is_empty() {
                continue;
            }

            // 1. Primary: Run real OS nslookup with explicit -type=<TYPE>
            let mut cmd = Command::new("nslookup");
            cmd.args([&format!("-type={}", norm_type), &clean_host]);
            #[cfg(target_os = "windows")]
            cmd.creation_flags(0x08000000);

            let mut type_records = Vec::new();
            if let Ok(out) = cmd.output().await {
                let stdout = String::from_utf8_lossy(&out.stdout);
                let stderr = String::from_utf8_lossy(&out.stderr);
                let combined = format!("{}\n{}", stdout, stderr);
                type_records = Self::parse_nslookup_output(&combined, &clean_host, &norm_type);
            }

            // 2. Fallback: If local nslookup returned 0 records for this specific record type,
            // query DNS-over-HTTPS (Google Public DNS JSON API) for the exact record type.
            if type_records.is_empty() {
                if let Ok(doh_records) = Self::lookup_dns_doh(&clean_host, &norm_type).await {
                    type_records = doh_records;
                }
            }

            results.extend(type_records);
        }

        results
    }

    pub fn parse_nslookup_output(output: &str, host: &str, record_type: &str) -> Vec<DnsRecordResult> {
        let mut results = Vec::new();
        let norm_type = record_type.trim().to_uppercase();
        let lines: Vec<&str> = output.lines().collect();

        // Skip the initial DNS Resolver Server header ("Server: ..." and its "Address: ...")
        let mut idx = 0;
        let mut start_idx = 0;
        while idx < lines.len() {
            let trimmed = lines[idx].trim();
            if trimmed.starts_with("Server:") {
                idx += 1;
                while idx < lines.len() {
                    let next_trimmed = lines[idx].trim();
                    if next_trimmed.starts_with("Address:") || next_trimmed.starts_with("Addresses:") {
                        idx += 1;
                        start_idx = idx;
                        break;
                    } else if next_trimmed.is_empty() {
                        start_idx = idx;
                        break;
                    }
                    idx += 1;
                }
                break;
            }
            idx += 1;
        }

        let answer_lines = &lines[start_idx..];
        let clean_query_host = host.trim().trim_end_matches('.');

        match norm_type.as_str() {
            "A" => {
                let mut in_addresses_block = false;
                let mut current_name = clean_query_host.to_string();

                for raw_line in answer_lines {
                    let trimmed = raw_line.trim();
                    if trimmed.is_empty() {
                        in_addresses_block = false;
                        continue;
                    }

                    if trimmed.starts_with("Name:") {
                        if let Some(rhs) = trimmed.splitn(2, ':').nth(1) {
                            let n = rhs.trim().trim_end_matches('.');
                            if !n.is_empty() {
                                current_name = n.to_string();
                            }
                        }
                        in_addresses_block = false;
                    } else if trimmed.starts_with("Address:") || trimmed.starts_with("Addresses:") {
                        in_addresses_block = true;
                        if let Some(rhs) = trimmed.splitn(2, ':').nth(1) {
                            for token in rhs.split(|c: char| c == ',' || c.is_whitespace()) {
                                let cand = token.trim();
                                if let Ok(ipv4) = cand.parse::<std::net::Ipv4Addr>() {
                                    results.push(DnsRecordResult {
                                        record_type: "A".to_string(),
                                        name: current_name.clone(),
                                        value: ipv4.to_string(),
                                        ttl: 300,
                                    });
                                }
                            }
                        }
                    } else if in_addresses_block
                        && (raw_line.starts_with(' ') || raw_line.starts_with('\t'))
                        && !trimmed.starts_with("Aliases:")
                    {
                        for token in trimmed.split(|c: char| c == ',' || c.is_whitespace()) {
                            let cand = token.trim();
                            if let Ok(ipv4) = cand.parse::<std::net::Ipv4Addr>() {
                                results.push(DnsRecordResult {
                                    record_type: "A".to_string(),
                                    name: current_name.clone(),
                                    value: ipv4.to_string(),
                                    ttl: 300,
                                });
                            }
                        }
                    } else if trimmed.contains("internet address =") {
                        let parts: Vec<&str> = trimmed.splitn(2, "internet address =").collect();
                        if parts.len() == 2 {
                            let lhs = parts[0].trim().trim_end_matches('.');
                            if lhs.eq_ignore_ascii_case(clean_query_host)
                                || lhs.eq_ignore_ascii_case(&current_name)
                            {
                                if let Ok(ipv4) = parts[1].trim().parse::<std::net::Ipv4Addr>() {
                                    results.push(DnsRecordResult {
                                        record_type: "A".to_string(),
                                        name: lhs.to_string(),
                                        value: ipv4.to_string(),
                                        ttl: 300,
                                    });
                                }
                            }
                        }
                        in_addresses_block = false;
                    } else {
                        in_addresses_block = false;
                    }
                }
            }
            "AAAA" => {
                let mut in_addresses_block = false;
                let mut current_name = clean_query_host.to_string();

                for raw_line in answer_lines {
                    let trimmed = raw_line.trim();
                    if trimmed.is_empty() {
                        in_addresses_block = false;
                        continue;
                    }

                    if trimmed.starts_with("Name:") {
                        if let Some(rhs) = trimmed.splitn(2, ':').nth(1) {
                            let n = rhs.trim().trim_end_matches('.');
                            if !n.is_empty() {
                                current_name = n.to_string();
                            }
                        }
                        in_addresses_block = false;
                    } else if trimmed.starts_with("Address:") || trimmed.starts_with("Addresses:") {
                        in_addresses_block = true;
                        // Use splitn(2, ':') so colons inside IPv6 addresses are preserved intact
                        if let Some(rhs) = trimmed.splitn(2, ':').nth(1) {
                            for token in rhs.split(|c: char| c == ',' || c.is_whitespace()) {
                                let cand = token.trim();
                                if let Ok(ipv6) = cand.parse::<std::net::Ipv6Addr>() {
                                    results.push(DnsRecordResult {
                                        record_type: "AAAA".to_string(),
                                        name: current_name.clone(),
                                        value: ipv6.to_string(),
                                        ttl: 300,
                                    });
                                }
                            }
                        }
                    } else if in_addresses_block
                        && (raw_line.starts_with(' ') || raw_line.starts_with('\t'))
                        && !trimmed.starts_with("Aliases:")
                    {
                        for token in trimmed.split(|c: char| c == ',' || c.is_whitespace()) {
                            let cand = token.trim();
                            if let Ok(ipv6) = cand.parse::<std::net::Ipv6Addr>() {
                                results.push(DnsRecordResult {
                                    record_type: "AAAA".to_string(),
                                    name: current_name.clone(),
                                    value: ipv6.to_string(),
                                    ttl: 300,
                                });
                            }
                        }
                    } else if trimmed.contains("AAAA address =") || trimmed.contains("has AAAA address") {
                        let sep = if trimmed.contains("AAAA address =") {
                            "AAAA address ="
                        } else {
                            "has AAAA address"
                        };
                        let parts: Vec<&str> = trimmed.splitn(2, sep).collect();
                        if parts.len() == 2 {
                            let lhs = parts[0].trim().trim_end_matches('.');
                            if lhs.eq_ignore_ascii_case(clean_query_host)
                                || lhs.eq_ignore_ascii_case(&current_name)
                            {
                                if let Ok(ipv6) = parts[1].trim().parse::<std::net::Ipv6Addr>() {
                                    results.push(DnsRecordResult {
                                        record_type: "AAAA".to_string(),
                                        name: lhs.to_string(),
                                        value: ipv6.to_string(),
                                        ttl: 300,
                                    });
                                }
                            }
                        }
                        in_addresses_block = false;
                    } else {
                        in_addresses_block = false;
                    }
                }
            }
            "CNAME" => {
                let mut resolved_name: Option<String> = None;
                let mut has_alias = false;

                for raw_line in answer_lines {
                    let trimmed = raw_line.trim();
                    if trimmed.contains("canonical name =") {
                        let parts: Vec<&str> = trimmed.splitn(2, "canonical name =").collect();
                        if parts.len() == 2 {
                            let lhs = parts[0].trim().trim_end_matches('.');
                            let rhs = parts[1].trim().trim_end_matches('.');
                            if !rhs.is_empty() {
                                results.push(DnsRecordResult {
                                    record_type: "CNAME".to_string(),
                                    name: if lhs.is_empty() {
                                        clean_query_host.to_string()
                                    } else {
                                        lhs.to_string()
                                    },
                                    value: rhs.to_string(),
                                    ttl: 300,
                                });
                            }
                        }
                    } else if trimmed.starts_with("Name:") {
                        if let Some(rhs) = trimmed.splitn(2, ':').nth(1) {
                            let n = rhs.trim().trim_end_matches('.');
                            if !n.is_empty() && !n.eq_ignore_ascii_case(clean_query_host) {
                                resolved_name = Some(n.to_string());
                            }
                        }
                    } else if trimmed.starts_with("Aliases:") {
                        has_alias = true;
                    }
                }

                if results.is_empty() && has_alias {
                    if let Some(target_cname) = resolved_name {
                        results.push(DnsRecordResult {
                            record_type: "CNAME".to_string(),
                            name: clean_query_host.to_string(),
                            value: target_cname,
                            ttl: 300,
                        });
                    }
                }
            }
            "MX" => {
                for raw_line in answer_lines {
                    let trimmed = raw_line.trim();
                    if trimmed.contains("mail exchanger =") {
                        let domain_part = trimmed
                            .split_whitespace()
                            .next()
                            .unwrap_or(clean_query_host)
                            .trim_end_matches('.');

                        let pref = if let Some(p_idx) = trimmed.find("MX preference =") {
                            let after_p = &trimmed[p_idx + "MX preference =".len()..];
                            after_p.split(',').next().unwrap_or("").trim()
                        } else {
                            ""
                        };

                        if let Some(m_idx) = trimmed.find("mail exchanger =") {
                            let after_m = trimmed[m_idx + "mail exchanger =".len()..]
                                .trim()
                                .trim_end_matches('.');

                            let value = if !pref.is_empty() {
                                format!("{} (priority: {})", after_m, pref)
                            } else {
                                let mut tokens = after_m.splitn(2, char::is_whitespace);
                                let first = tokens.next().unwrap_or("").trim();
                                let second = tokens.next().unwrap_or("").trim().trim_end_matches('.');
                                if !second.is_empty() && first.chars().all(|c| c.is_ascii_digit()) {
                                    format!("{} (priority: {})", second, first)
                                } else {
                                    after_m.to_string()
                                }
                            };

                            if !value.is_empty() {
                                results.push(DnsRecordResult {
                                    record_type: "MX".to_string(),
                                    name: domain_part.to_string(),
                                    value,
                                    ttl: 300,
                                });
                            }
                        }
                    }
                }
            }
            "TXT" => {
                let mut in_txt_record = false;
                let mut current_txt_name = clean_query_host.to_string();
                let mut current_txt_chunks: Vec<String> = Vec::new();

                let flush_txt = |chunks: &mut Vec<String>,
                                 name: &str,
                                 out: &mut Vec<DnsRecordResult>| {
                    if !chunks.is_empty() {
                        let full_text = chunks.join("");
                        if !full_text.is_empty() {
                            out.push(DnsRecordResult {
                                record_type: "TXT".to_string(),
                                name: name.to_string(),
                                value: full_text,
                                ttl: 300,
                            });
                        }
                        chunks.clear();
                    }
                };

                for raw_line in answer_lines {
                    let trimmed = raw_line.trim();
                    if trimmed.contains("text =") {
                        flush_txt(&mut current_txt_chunks, &current_txt_name, &mut results);
                        in_txt_record = true;

                        let parts: Vec<&str> = trimmed.splitn(2, "text =").collect();
                        let lhs = parts[0].trim().trim_end_matches('.');
                        current_txt_name = if lhs.is_empty() {
                            clean_query_host.to_string()
                        } else {
                            lhs.to_string()
                        };

                        if let Some(rhs) = parts.get(1) {
                            let rhs_trimmed = rhs.trim();
                            if !rhs_trimmed.is_empty() {
                                let clean_chunk = rhs_trimmed
                                    .strip_prefix('"')
                                    .unwrap_or(rhs_trimmed)
                                    .strip_suffix('"')
                                    .unwrap_or(rhs_trimmed);
                                current_txt_chunks.push(clean_chunk.to_string());
                            }
                        }
                    } else if in_txt_record {
                        if trimmed.is_empty() {
                            continue;
                        } else if (raw_line.starts_with('\t') || raw_line.starts_with(' '))
                            && (trimmed.starts_with('"') || !trimmed.contains(" = "))
                        {
                            let clean_chunk = trimmed
                                .strip_prefix('"')
                                .unwrap_or(trimmed);
                            let clean_chunk = clean_chunk
                                .strip_suffix('"')
                                .unwrap_or(clean_chunk);
                            current_txt_chunks.push(clean_chunk.to_string());
                        } else {
                            flush_txt(&mut current_txt_chunks, &current_txt_name, &mut results);
                            in_txt_record = false;
                        }
                    }
                }

                flush_txt(&mut current_txt_chunks, &current_txt_name, &mut results);
            }
            _ => {}
        }

        results
    }

    async fn lookup_dns_doh(host: &str, record_type: &str) -> Result<Vec<DnsRecordResult>> {
        let expected_type_id: u64 = match record_type {
            "A" => 1,
            "CNAME" => 5,
            "MX" => 15,
            "TXT" => 16,
            "AAAA" => 28,
            _ => return Ok(Vec::new()),
        };

        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(4))
            .build()?;

        let url = format!(
            "https://dns.google/resolve?name={}&type={}",
            host, record_type
        );

        let resp = client
            .get(&url)
            .header("Accept", "application/dns-json")
            .send()
            .await?;

        if !resp.status().is_success() {
            return Ok(Vec::new());
        }

        let json: serde_json::Value = resp.json().await?;
        let mut results = Vec::new();

        if let Some(answers) = json.get("Answer").and_then(|a| a.as_array()) {
            for ans in answers {
                let rtype = ans.get("type").and_then(|t| t.as_u64()).unwrap_or(0);
                if rtype != expected_type_id {
                    continue;
                }

                let name = ans
                    .get("name")
                    .and_then(|n| n.as_str())
                    .unwrap_or(host)
                    .trim_end_matches('.')
                    .to_string();
                let ttl = ans.get("TTL").and_then(|t| t.as_u64()).unwrap_or(300) as u32;
                let raw_data = ans.get("data").and_then(|d| d.as_str()).unwrap_or("").trim();
                if raw_data.is_empty() {
                    continue;
                }

                let formatted_value = match record_type {
                    "MX" => {
                        let mut parts = raw_data.splitn(2, char::is_whitespace);
                        let pref = parts.next().unwrap_or("").trim();
                        let exch = parts.next().unwrap_or("").trim().trim_end_matches('.');
                        if !exch.is_empty() && !pref.is_empty() {
                            format!("{} (priority: {})", exch, pref)
                        } else {
                            raw_data.trim_end_matches('.').to_string()
                        }
                    }
                    "CNAME" => raw_data.trim_end_matches('.').to_string(),
                    "TXT" => raw_data
                        .strip_prefix('"')
                        .unwrap_or(raw_data)
                        .strip_suffix('"')
                        .unwrap_or(raw_data)
                        .to_string(),
                    _ => raw_data.to_string(),
                };

                results.push(DnsRecordResult {
                    record_type: record_type.to_string(),
                    name,
                    value: formatted_value,
                    ttl,
                });
            }
        }

        Ok(results)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_nslookup_a_and_aaaa() {
        let a_out = "Server:  router.lan\r\nAddress:  192.168.88.1\r\n\r\nNon-authoritative answer:\r\nName:    google.com\r\nAddresses:  74.125.24.139\r\n\t  74.125.24.102\r\n";
        let a_res = NetToolsManager::parse_nslookup_output(a_out, "google.com", "A");
        assert_eq!(a_res.len(), 2);
        assert_eq!(a_res[0].record_type, "A");
        assert_eq!(a_res[0].value, "74.125.24.139");
        assert_eq!(a_res[1].value, "74.125.24.102");

        let aaaa_out = "Server:  router.lan\r\nAddress:  192.168.88.1\r\n\r\nNon-authoritative answer:\r\nName:    google.com\r\nAddresses:  2404:6800:4003:c03::8a\r\n\t  2404:6800:4003:c03::64\r\n";
        let aaaa_res = NetToolsManager::parse_nslookup_output(aaaa_out, "google.com", "AAAA");
        assert_eq!(aaaa_res.len(), 2);
        assert_eq!(aaaa_res[0].record_type, "AAAA");
        assert_eq!(aaaa_res[0].value, "2404:6800:4003:c03::8a");
        assert_eq!(aaaa_res[1].value, "2404:6800:4003:c03::64");
    }

    #[test]
    fn test_parse_nslookup_cname_mx_txt() {
        let cname_out = "Server:  router.lan\r\nAddress:  192.168.88.1\r\n\r\nNon-authoritative answer:\r\nwww.github.com\tcanonical name = github.com\r\n";
        let cname_res = NetToolsManager::parse_nslookup_output(cname_out, "www.github.com", "CNAME");
        assert_eq!(cname_res.len(), 1);
        assert_eq!(cname_res[0].record_type, "CNAME");
        assert_eq!(cname_res[0].value, "github.com");

        let mx_out = "Server:  router.lan\r\nAddress:  192.168.88.1\r\n\r\nNon-authoritative answer:\r\ngoogle.com\tMX preference = 10, mail exchanger = smtp.google.com\r\ngoogle.com\tnameserver = ns1.google.com\r\n";
        let mx_res = NetToolsManager::parse_nslookup_output(mx_out, "google.com", "MX");
        assert_eq!(mx_res.len(), 1);
        assert_eq!(mx_res[0].record_type, "MX");
        assert_eq!(mx_res[0].value, "smtp.google.com (priority: 10)");

        let txt_out = "Server:  router.lan\r\nAddress:  192.168.88.1\r\n\r\nNon-authoritative answer:\r\ngoogle.com\ttext =\r\n\r\n\t\"v=spf1 include:_spf.google.com ~all\"\r\ngoogle.com\ttext =\r\n\r\n\t\"google-site-verification=4ibFUgB-wXLQ_S7vsXVomSTVamuOXBiVAzpR5IZ87D0\"\r\ngoogle.com\tnameserver = ns2.google.com\r\n";
        let txt_res = NetToolsManager::parse_nslookup_output(txt_out, "google.com", "TXT");
        assert_eq!(txt_res.len(), 2);
        assert_eq!(txt_res[0].record_type, "TXT");
        assert_eq!(txt_res[0].value, "v=spf1 include:_spf.google.com ~all");
        assert_eq!(txt_res[1].value, "google-site-verification=4ibFUgB-wXLQ_S7vsXVomSTVamuOXBiVAzpR5IZ87D0");
    }
}

