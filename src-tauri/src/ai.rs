use std::sync::Arc;
use serde::{Deserialize, Serialize};
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, CONTENT_TYPE};
use anyhow::{bail, Context, Result};

use crate::models::AttachedPaneBuffer;
use crate::vault::VaultManager;

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize)]
pub struct OpenAiChatRequest {
    pub model: String,
    pub messages: Vec<ChatMessage>,
    pub temperature: f32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reasoning_effort: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct OpenAiChoice {
    pub message: Option<ChatMessage>,
}

#[derive(Debug, Deserialize)]
pub struct OpenAiChatResponse {
    pub choices: Vec<OpenAiChoice>,
}

#[derive(Debug, Deserialize)]
pub struct OpenAiModelItem {
    pub id: String,
}

#[derive(Debug, Deserialize)]
pub struct OpenAiModelListResponse {
    pub data: Vec<OpenAiModelItem>,
}

// Gemini API formats
#[derive(Debug, Deserialize)]
pub struct GeminiModelItem {
    pub name: String,
    #[serde(rename = "displayName")]
    pub display_name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct GeminiModelListResponse {
    pub models: Option<Vec<GeminiModelItem>>,
}

#[derive(Debug, Deserialize)]
pub struct GeminiPartResponse {
    pub text: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct GeminiContentResponse {
    pub parts: Option<Vec<GeminiPartResponse>>,
}

#[derive(Debug, Deserialize)]
pub struct GeminiCandidate {
    pub content: Option<GeminiContentResponse>,
}

#[derive(Debug, Deserialize)]
pub struct GeminiGenerateResponse {
    pub candidates: Option<Vec<GeminiCandidate>>,
}

// Anthropic API formats
#[derive(Debug, Deserialize)]
pub struct AnthropicModelItem {
    pub id: String,
}

#[derive(Debug, Deserialize)]
pub struct AnthropicModelListResponse {
    pub data: Option<Vec<AnthropicModelItem>>,
}

#[derive(Debug, Deserialize)]
pub struct AnthropicContentBlock {
    pub text: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct AnthropicMessageResponse {
    pub content: Option<Vec<AnthropicContentBlock>>,
}

pub struct AiClient {
    vault: Arc<VaultManager>,
    http_client: reqwest::Client,
}

impl AiClient {
    pub fn new(vault: Arc<VaultManager>) -> Self {
        Self {
            vault,
            http_client: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(45))
                .build()
                .unwrap_or_default(),
        }
    }

    /// Fetches live models directly from the selected provider's endpoint
    pub async fn fetch_models(
        &self,
        provider: &str,
        api_key: &str,
        custom_base_url: Option<String>,
    ) -> Result<Vec<String>> {
        if api_key.trim().is_empty() && provider != "custom" {
            bail!("API Key is required to fetch available models.");
        }

        match provider {
            "openai" => {
                let url = "https://api.openai.com/v1/models";
                let resp = self
                    .http_client
                    .get(url)
                    .header(AUTHORIZATION, format!("Bearer {}", api_key.trim()))
                    .send()
                    .await
                    .context("Failed to connect to OpenAI API endpoint")?;

                if !resp.status().is_success() {
                    let err_text = resp.text().await.unwrap_or_default();
                    bail!("OpenAI API error: {}", err_text);
                }

                let list: OpenAiModelListResponse = resp.json().await?;
                let mut models: Vec<String> = list
                    .data
                    .into_iter()
                    .map(|m| m.id)
                    .filter(|id| id.contains("gpt") || id.contains("o1") || id.contains("o3") || id.contains("o4"))
                    .collect();
                models.sort();
                Ok(models)
            }
            "gemini" => {
                let url = format!(
                    "https://generativelanguage.googleapis.com/v1beta/models?key={}",
                    api_key.trim()
                );
                let resp = self
                    .http_client
                    .get(&url)
                    .send()
                    .await
                    .context("Failed to connect to Google Gemini API endpoint")?;

                if !resp.status().is_success() {
                    let err_text = resp.text().await.unwrap_or_default();
                    bail!("Gemini API error: {}", err_text);
                }

                let list: GeminiModelListResponse = resp.json().await?;
                let mut models: Vec<String> = list
                    .models
                    .unwrap_or_default()
                    .into_iter()
                    .map(|m| m.name.replace("models/", ""))
                    .filter(|id| id.contains("gemini"))
                    .collect();
                models.sort();
                Ok(models)
            }
            "anthropic" => {
                let url = "https://api.anthropic.com/v1/models";
                let resp = self
                    .http_client
                    .get(url)
                    .header("x-api-key", api_key.trim())
                    .header("anthropic-version", "2023-06-01")
                    .send()
                    .await
                    .context("Failed to connect to Anthropic API endpoint")?;

                if !resp.status().is_success() {
                    let err_text = resp.text().await.unwrap_or_default();
                    bail!("Anthropic API error: {}", err_text);
                }

                let list: AnthropicModelListResponse = resp.json().await?;
                let mut models: Vec<String> = list
                    .data
                    .unwrap_or_default()
                    .into_iter()
                    .map(|m| m.id)
                    .collect();
                models.sort();
                Ok(models)
            }
            "openrouter" => {
                let url = "https://openrouter.ai/api/v1/models";
                let resp = self
                    .http_client
                    .get(url)
                    .header(AUTHORIZATION, format!("Bearer {}", api_key.trim()))
                    .send()
                    .await
                    .context("Failed to connect to OpenRouter API endpoint")?;

                if !resp.status().is_success() {
                    let err_text = resp.text().await.unwrap_or_default();
                    bail!("OpenRouter API error: {}", err_text);
                }

                let list: OpenAiModelListResponse = resp.json().await?;
                let mut models: Vec<String> = list.data.into_iter().map(|m| m.id).collect();
                models.sort();
                Ok(models)
            }
            "custom" => {
                let base = custom_base_url
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or_else(|| "http://localhost:11434/v1".to_string());
                let url = format!("{}/models", base.trim_end_matches('/'));
                let mut req = self.http_client.get(&url);
                if !api_key.trim().is_empty() {
                    req = req.header(AUTHORIZATION, format!("Bearer {}", api_key.trim()));
                }
                let resp = req
                    .send()
                    .await
                    .context("Failed to connect to custom API endpoint")?;

                if !resp.status().is_success() {
                    let err_text = resp.text().await.unwrap_or_default();
                    bail!("Custom API error: {}", err_text);
                }

                let list: OpenAiModelListResponse = resp.json().await?;
                let mut models: Vec<String> = list.data.into_iter().map(|m| m.id).collect();
                models.sort();
                Ok(models)
            }
            _ => bail!("Unsupported AI provider: {}", provider),
        }
    }

    pub async fn query_ai(
        &self,
        prompt: &str,
        attached_buffers: Vec<AttachedPaneBuffer>,
        effort: Option<String>,
    ) -> Result<String> {
        let settings = self.vault.get_settings().await;
        let api_key = settings.ai_api_key.trim();

        // Require explicit API key configuration (except local custom endpoint without auth)
        if api_key.is_empty() && settings.ai_provider != "custom" {
            bail!(
                "API Key untuk provider '{}' belum diatur. Silakan buka Settings (Ctrl+,) > tab AI Provider, masukkan API Key Anda, pilih model, lalu klik Save Changes.",
                settings.ai_provider.to_uppercase()
            );
        }

        let mut system_context = String::from(
            "You are OpTerm Assistant, an elite Systems Operations & SSH Copilot by Zefoton Technologies. \
             You help operators inspect servers, troubleshoot incidents, and run production-safe commands.\n\
             When you recommend commands, wrap each runnable command inside a markdown code block with the language `bash` or `sh`, \
             and prefix dangerous actions with a clear explanation.\n\n"
        );

        if !attached_buffers.is_empty() {
            system_context.push_str("=== ATTACHED LIVE TERMINAL BUFFER(S) ===\n");
            for buf in attached_buffers {
                system_context.push_str(&format!("--- Pane ID: {} ---\n", buf.pane_id));
                for line in buf.buffer {
                    system_context.push_str(&format!("{}\n", line));
                }
            }
            system_context.push_str("=========================================\n");
        }

        let selected_effort = effort.unwrap_or_else(|| settings.ai_reasoning_effort.clone());
        let selected_model = if settings.ai_selected_model.trim().is_empty() {
            match settings.ai_provider.as_str() {
                "gemini" => "gemini-2.5-flash".to_string(),
                "anthropic" => "claude-3-5-sonnet-latest".to_string(),
                _ => "gpt-4o-mini".to_string(),
            }
        } else {
            settings.ai_selected_model.trim().to_string()
        };

        // 1. Google Gemini Native API
        if settings.ai_provider == "gemini" {
            let model_clean = selected_model.trim_start_matches("models/");
            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
                model_clean, api_key
            );
            let payload = serde_json::json!({
                "systemInstruction": {
                    "parts": [{ "text": system_context }]
                },
                "contents": [
                    {
                        "role": "user",
                        "parts": [{ "text": prompt }]
                    }
                ],
                "generationConfig": {
                    "temperature": if selected_effort == "high" { 0.1 } else { 0.3 }
                }
            });

            let resp = self
                .http_client
                .post(&url)
                .json(&payload)
                .send()
                .await
                .context("Failed to connect to Google Gemini API")?;

            if !resp.status().is_success() {
                let status = resp.status();
                let err_body = resp.text().await.unwrap_or_default();
                bail!("Gemini API HTTP {}: {}", status, err_body);
            }

            let parsed: GeminiGenerateResponse = resp
                .json()
                .await
                .context("Failed to parse Gemini API JSON response")?;

            if let Some(candidates) = parsed.candidates {
                for cand in candidates {
                    if let Some(content) = cand.content {
                        if let Some(parts) = content.parts {
                            let combined: Vec<String> =
                                parts.into_iter().filter_map(|p| p.text).collect();
                            if !combined.is_empty() {
                                return Ok(combined.join("\n"));
                            }
                        }
                    }
                }
            }
            bail!("Gemini API returned an empty response.");
        }

        // 2. Anthropic Claude Native API
        if settings.ai_provider == "anthropic" {
            let url = "https://api.anthropic.com/v1/messages";
            let payload = serde_json::json!({
                "model": selected_model,
                "max_tokens": 2048,
                "system": system_context,
                "messages": [
                    {
                        "role": "user",
                        "content": prompt
                    }
                ]
            });

            let resp = self
                .http_client
                .post(url)
                .header("x-api-key", api_key)
                .header("anthropic-version", "2023-06-01")
                .header(CONTENT_TYPE, "application/json")
                .json(&payload)
                .send()
                .await
                .context("Failed to connect to Anthropic Claude API")?;

            if !resp.status().is_success() {
                let status = resp.status();
                let err_body = resp.text().await.unwrap_or_default();
                bail!("Anthropic API HTTP {}: {}", status, err_body);
            }

            let parsed: AnthropicMessageResponse = resp
                .json()
                .await
                .context("Failed to parse Anthropic API JSON response")?;

            if let Some(blocks) = parsed.content {
                let texts: Vec<String> = blocks.into_iter().filter_map(|b| b.text).collect();
                if !texts.is_empty() {
                    return Ok(texts.join("\n"));
                }
            }
            bail!("Anthropic API returned an empty response.");
        }

        // 3. OpenAI / OpenRouter / Custom OpenAI-Compatible API
        let (endpoint, auth_header_val) = match settings.ai_provider.as_str() {
            "openrouter" => (
                "https://openrouter.ai/api/v1/chat/completions".to_string(),
                Some(format!("Bearer {}", api_key)),
            ),
            "custom" => {
                let base = settings
                    .ai_custom_base_url
                    .as_deref()
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or("http://localhost:11434/v1");
                (
                    format!("{}/chat/completions", base.trim_end_matches('/')),
                    if !api_key.is_empty() {
                        Some(format!("Bearer {}", api_key))
                    } else {
                        None
                    },
                )
            }
            _ => (
                "https://api.openai.com/v1/chat/completions".to_string(),
                Some(format!("Bearer {}", api_key)),
            ),
        };

        let messages = vec![
            ChatMessage {
                role: "system".to_string(),
                content: system_context,
            },
            ChatMessage {
                role: "user".to_string(),
                content: prompt.to_string(),
            },
        ];

        let req_body = OpenAiChatRequest {
            model: selected_model.clone(),
            messages,
            temperature: if selected_effort == "high" { 0.1 } else { 0.3 },
            reasoning_effort: if selected_model.contains("o1") || selected_model.contains("o3") {
                Some(selected_effort)
            } else {
                None
            },
        };

        let mut headers = HeaderMap::new();
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        if let Some(auth_val) = auth_header_val {
            if let Ok(v) = HeaderValue::from_str(&auth_val) {
                headers.insert(AUTHORIZATION, v);
            }
        }

        let resp = self
            .http_client
            .post(&endpoint)
            .headers(headers)
            .json(&req_body)
            .send()
            .await
            .with_context(|| format!("Failed to connect to {} API endpoint", settings.ai_provider))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let err = resp.text().await.unwrap_or_default();
            bail!("{} API HTTP {}: {}", settings.ai_provider.to_uppercase(), status, err);
        }

        let body: OpenAiChatResponse = resp
            .json()
            .await
            .context("Failed to parse chat completion JSON response")?;

        if let Some(first_choice) = body.choices.into_iter().next() {
            if let Some(msg) = first_choice.message {
                return Ok(msg.content);
            }
        }

        bail!("AI Provider returned an empty choices array.")
    }
}
