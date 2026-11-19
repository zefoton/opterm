use serde::Serialize;
use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex};

pub const DEFAULT_SCROLLBACK: usize = 10_000;

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(tag = "kind", content = "value")]
pub enum TerminalColor {
    Default,
    Indexed(u8),
    Rgb(u8, u8, u8),
}

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct CellAttrs {
    pub bold: bool,
    pub dim: bool,
    pub italic: bool,
    pub underline: bool,
    pub strikethrough: bool,
    pub reverse: bool,
    pub hidden: bool,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct TerminalCell {
    pub ch: String,
    pub fg: TerminalColor,
    pub bg: TerminalColor,
    pub attrs: CellAttrs,
    pub width: u8,
}

impl Default for TerminalCell {
    fn default() -> Self {
        Self {
            ch: " ".to_string(),
            fg: TerminalColor::Default,
            bg: TerminalColor::Default,
            attrs: CellAttrs::default(),
            width: 1,
        }
    }
}

#[derive(Clone, Debug, Serialize)]
pub struct TerminalSnapshot {
    pub cols: usize,
    pub rows: usize,
    pub cells: Vec<Vec<TerminalCell>>,
    pub cursor_col: usize,
    pub cursor_row: usize,
    pub cursor_visible: bool,
    pub title: Option<String>,
    pub alternate_screen: bool,
    pub scrollback_lines: usize,
}

#[derive(Clone, Debug, Default)]
struct Modes {
    alternate_screen: bool,
    bracketed_paste: bool,
    application_cursor: bool,
    mouse_tracking: bool,
    cursor_visible: bool,
    auto_wrap: bool,
    insert: bool,
}

#[derive(Clone, Debug)]
struct TerminalBuffer {
    rows: Vec<Vec<TerminalCell>>,
    scrollback: VecDeque<Vec<TerminalCell>>,
    scrollback_limit: usize,
}

impl TerminalBuffer {
    fn new(cols: usize, rows: usize, scrollback_limit: usize) -> Self {
        Self {
            rows: vec![vec![TerminalCell::default(); cols]; rows],
            scrollback: VecDeque::with_capacity(scrollback_limit.min(1024)),
            scrollback_limit,
        }
    }

    fn blank_row(&self, cols: usize) -> Vec<TerminalCell> {
        vec![TerminalCell::default(); cols]
    }

    fn push_scrollback(&mut self, row: Vec<TerminalCell>) {
        if self.scrollback_limit == 0 {
            return;
        }
        if self.scrollback.len() >= self.scrollback_limit {
            self.scrollback.pop_front();
        }
        self.scrollback.push_back(row);
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum ParserState {
    Ground,
    Escape,
    Csi,
    Osc,
    OscEscape,
}

/// A deliberately small, dependency-free VT parser. It owns terminal semantics;
/// the GPU renderer can consume TerminalSnapshot without depending on xterm.js.
#[derive(Clone, Debug)]
pub struct TerminalState {
    cols: usize,
    rows: usize,
    main: TerminalBuffer,
    alternate: TerminalBuffer,
    modes: Modes,
    cursor_col: usize,
    cursor_row: usize,
    saved_cursor: (usize, usize),
    fg: TerminalColor,
    bg: TerminalColor,
    attrs: CellAttrs,
    parser_state: ParserState,
    csi: Vec<u8>,
    osc: Vec<u8>,
    utf8_pending: Vec<u8>,
    title: Option<String>,
    dirty: bool,
}

impl TerminalState {
    pub fn new(cols: usize, rows: usize, scrollback_limit: usize) -> Self {
        let cols = cols.max(1);
        let rows = rows.max(1);
        Self {
            cols,
            rows,
            main: TerminalBuffer::new(cols, rows, scrollback_limit),
            alternate: TerminalBuffer::new(cols, rows, 0),
            modes: Modes {
                cursor_visible: true,
                auto_wrap: true,
                ..Modes::default()
            },
            cursor_col: 0,
            cursor_row: 0,
            saved_cursor: (0, 0),
            fg: TerminalColor::Default,
            bg: TerminalColor::Default,
            attrs: CellAttrs::default(),
            parser_state: ParserState::Ground,
            csi: Vec::with_capacity(16),
            osc: Vec::with_capacity(64),
            utf8_pending: Vec::with_capacity(4),
            title: None,
            dirty: true,
        }
    }

    fn active_buffer(&self) -> &TerminalBuffer {
        if self.modes.alternate_screen { &self.alternate } else { &self.main }
    }

    fn active_buffer_mut(&mut self) -> &mut TerminalBuffer {
        if self.modes.alternate_screen { &mut self.alternate } else { &mut self.main }
    }

    pub fn process_bytes(&mut self, bytes: &[u8]) {
        self.utf8_pending.extend_from_slice(bytes);
        let input = std::mem::take(&mut self.utf8_pending);
        let mut i = 0;
        while i < input.len() {
            let byte = input[i];
            match self.parser_state {
                ParserState::Ground => {
                    match byte {
                        0x1b => self.parser_state = ParserState::Escape,
                        0x07 => {}
                        0x08 => self.cursor_col = self.cursor_col.saturating_sub(1),
                        0x09 => self.cursor_col = ((self.cursor_col / 8) + 1) * 8,
                        0x0a | 0x0b | 0x0c => self.line_feed(),
                        0x0d => self.cursor_col = 0,
                        0x00..=0x1f | 0x7f => {}
                        _ => {
                            let width = utf8_char_width(byte);
                            if i + width > input.len() {
                                self.utf8_pending.extend_from_slice(&input[i..]);
                                break;
                            }
                            match std::str::from_utf8(&input[i..i + width]) {
                                Ok(text) => {
                                    if let Some(ch) = text.chars().next() { self.print_char(ch); }
                                    i += width - 1;
                                }
                                Err(_) => self.print_char('\u{fffd}'),
                            }
                        }
                    }
                }
                ParserState::Escape => match byte {
                    b'[' => { self.csi.clear(); self.parser_state = ParserState::Csi; }
                    b']' => { self.osc.clear(); self.parser_state = ParserState::Osc; }
                    b'7' => self.saved_cursor = (self.cursor_col, self.cursor_row),
                    b'8' => { self.cursor_col = self.saved_cursor.0.min(self.cols - 1); self.cursor_row = self.saved_cursor.1.min(self.rows - 1); }
                    b'D' => self.line_feed(),
                    b'E' => { self.cursor_col = 0; self.line_feed(); }
                    b'M' => self.reverse_index(),
                    b'c' => self.reset(),
                    b'=' => self.modes.application_cursor = true,
                    b'>' => self.modes.application_cursor = false,
                    _ => {}
                },
                ParserState::Csi => {
                    if (0x40..=0x7e).contains(&byte) {
                        let params = std::mem::take(&mut self.csi);
                        self.dispatch_csi(byte, &params);
                        self.parser_state = ParserState::Ground;
                    } else if self.csi.len() < 128 {
                        self.csi.push(byte);
                    }
                }
                ParserState::Osc => match byte {
                    0x07 => { let osc = std::mem::take(&mut self.osc); self.dispatch_osc(&osc); self.parser_state = ParserState::Ground; }
                    0x1b => self.parser_state = ParserState::OscEscape,
                    _ if self.osc.len() < 4096 => self.osc.push(byte),
                    _ => {}
                },
                ParserState::OscEscape => {
                    if byte == b'\\' { let osc = std::mem::take(&mut self.osc); self.dispatch_osc(&osc); self.parser_state = ParserState::Ground; }
                    else { self.parser_state = ParserState::Osc; }
                }
            }
            i += 1;
        }
        self.dirty = true;
    }

    fn print_char(&mut self, ch: char) {
        if self.cursor_col >= self.cols {
            if self.modes.auto_wrap { self.cursor_col = 0; self.line_feed(); }
            else { self.cursor_col = self.cols - 1; }
        }
        let cell = TerminalCell { ch: ch.to_string(), fg: self.fg.clone(), bg: self.bg.clone(), attrs: self.attrs.clone(), width: 1 };
        let col = self.cursor_col;
        let row = self.cursor_row;
        let insert = self.modes.insert;
        let cols = self.cols;
        let buffer = self.active_buffer_mut();
        if insert { buffer.rows[row].insert(col, cell); buffer.rows[row].truncate(cols); }
        else { buffer.rows[row][col] = cell; }
        self.cursor_col += 1;
    }

    fn line_feed(&mut self) {
        if self.cursor_row + 1 >= self.rows {
            let row = self.active_buffer_mut().rows.remove(0);
            self.active_buffer_mut().push_scrollback(row);
            let blank = self.active_buffer().blank_row(self.cols);
            self.active_buffer_mut().rows.push(blank);
        } else { self.cursor_row += 1; }
    }

    fn reverse_index(&mut self) {
        if self.cursor_row == 0 {
            let blank = self.active_buffer().blank_row(self.cols);
            self.active_buffer_mut().rows.insert(0, blank);
            self.active_buffer_mut().rows.pop();
        } else { self.cursor_row -= 1; }
    }

    fn reset(&mut self) {
        self.main = TerminalBuffer::new(self.cols, self.rows, self.main.scrollback_limit);
        self.alternate = TerminalBuffer::new(self.cols, self.rows, 0);
        self.cursor_col = 0; self.cursor_row = 0; self.fg = TerminalColor::Default; self.bg = TerminalColor::Default;
        self.attrs = CellAttrs::default(); self.modes = Modes { cursor_visible: true, auto_wrap: true, ..Modes::default() };
    }

    fn dispatch_csi(&mut self, command: u8, raw: &[u8]) {
        let text = String::from_utf8_lossy(raw);
        let private = text.starts_with('?');
        let text = text.trim_start_matches(['?', '>', '<', '!']);
        let params: Vec<usize> = if text.is_empty() { vec![0] } else { text.split(';').map(|p| p.parse().unwrap_or(0)).collect() };
        let p = |idx: usize, default: usize| if params.get(idx).copied().unwrap_or(0) == 0 { default } else { params[idx] };
        match command {
            b'A' => self.cursor_row = self.cursor_row.saturating_sub(p(0, 1)),
            b'B' | b'e' => self.cursor_row = (self.cursor_row + p(0, 1)).min(self.rows - 1),
            b'C' | b'a' => self.cursor_col = (self.cursor_col + p(0, 1)).min(self.cols - 1),
            b'D' => self.cursor_col = self.cursor_col.saturating_sub(p(0, 1)),
            b'G' | b'`' => self.cursor_col = p(0, 1).saturating_sub(1).min(self.cols - 1),
            b'd' => self.cursor_row = p(0, 1).saturating_sub(1).min(self.rows - 1),
            b'H' | b'f' => { self.cursor_row = p(0, 1).saturating_sub(1).min(self.rows - 1); self.cursor_col = p(1, 1).saturating_sub(1).min(self.cols - 1); }
            b'J' => self.erase_display(params.first().copied().unwrap_or(0)),
            b'K' => self.erase_line(params.first().copied().unwrap_or(0)),
            b'P' => self.delete_chars(p(0, 1)),
            b'@' => self.insert_chars(p(0, 1)),
            b'L' => self.insert_lines(p(0, 1)),
            b'M' => self.delete_lines(p(0, 1)),
            b'm' => self.sgr(&params),
            b'h' if private => self.set_private_mode(&params, true),
            b'l' if private => self.set_private_mode(&params, false),
            b's' => self.saved_cursor = (self.cursor_col, self.cursor_row),
            b'u' => { self.cursor_col = self.saved_cursor.0.min(self.cols - 1); self.cursor_row = self.saved_cursor.1.min(self.rows - 1); }
            b'c' => {}
            _ => {}
        }
    }

    fn set_private_mode(&mut self, params: &[usize], enabled: bool) {
        for mode in params {
            match mode {
                1 => self.modes.application_cursor = enabled,
                25 => self.modes.cursor_visible = enabled,
                47 | 1047 | 1049 => {
                    self.modes.alternate_screen = enabled;
                    if enabled { self.alternate = TerminalBuffer::new(self.cols, self.rows, 0); self.cursor_col = 0; self.cursor_row = 0; }
                }
                1000 | 1002 | 1003 | 1006 | 1016 => self.modes.mouse_tracking = enabled,
                2004 => self.modes.bracketed_paste = enabled,
                _ => {}
            }
        }
    }

    fn sgr(&mut self, params: &[usize]) {
        let mut i = 0;
        while i < params.len() {
            match params[i] {
                0 => { self.fg = TerminalColor::Default; self.bg = TerminalColor::Default; self.attrs = CellAttrs::default(); }
                1 => self.attrs.bold = true, 2 => self.attrs.dim = true, 3 => self.attrs.italic = true,
                4 => self.attrs.underline = true, 7 => self.attrs.reverse = true, 8 => self.attrs.hidden = true,
                9 => self.attrs.strikethrough = true, 22 => { self.attrs.bold = false; self.attrs.dim = false; },
                23 => self.attrs.italic = false, 24 => self.attrs.underline = false, 27 => self.attrs.reverse = false,
                28 => self.attrs.hidden = false, 29 => self.attrs.strikethrough = false,
                30..=37 => self.fg = TerminalColor::Indexed((params[i] - 30) as u8),
                39 => self.fg = TerminalColor::Default,
                40..=47 => self.bg = TerminalColor::Indexed((params[i] - 40) as u8),
                49 => self.bg = TerminalColor::Default,
                90..=97 => self.fg = TerminalColor::Indexed((params[i] - 90 + 8) as u8),
                100..=107 => self.bg = TerminalColor::Indexed((params[i] - 100 + 8) as u8),
                38 | 48 if i + 2 < params.len() && params[i + 1] == 5 => {
                    let color = TerminalColor::Indexed(params[i + 2].min(255) as u8); if params[i] == 38 { self.fg = color; } else { self.bg = color; } i += 2;
                }
                38 | 48 if i + 4 < params.len() && params[i + 1] == 2 => {
                    let color = TerminalColor::Rgb(params[i + 2].min(255) as u8, params[i + 3].min(255) as u8, params[i + 4].min(255) as u8); if params[i] == 38 { self.fg = color; } else { self.bg = color; } i += 4;
                }
                _ => {}
            }
            i += 1;
        }
    }

    fn erase_display(&mut self, mode: usize) {
        let blank = TerminalCell::default();
        let row = self.cursor_row; let col = self.cursor_col;
        let buffer = self.active_buffer_mut();
        match mode {
            2 => for line in &mut buffer.rows { line.fill(blank.clone()); },
            1 => { for line in &mut buffer.rows[..row] { line.fill(blank.clone()); } buffer.rows[row][..=col].fill(blank); }
            _ => { buffer.rows[row][col..].fill(blank.clone()); for line in &mut buffer.rows[(row + 1)..] { line.fill(blank.clone()); } }
        }
    }

    fn erase_line(&mut self, mode: usize) {
        let blank = TerminalCell::default(); let row = self.cursor_row; let col = self.cursor_col;
        let line = &mut self.active_buffer_mut().rows[row];
        match mode { 2 => line.fill(blank), 1 => line[..=col].fill(blank), _ => line[col..].fill(blank) }
    }

    fn delete_chars(&mut self, count: usize) {
        let count = count.min(self.cols); let row = self.cursor_row; let col = self.cursor_col; let cols = self.cols;
        let line = &mut self.active_buffer_mut().rows[row];
        line.drain(col..(col + count).min(cols)); line.extend(std::iter::repeat(TerminalCell::default()).take(count)); line.truncate(cols);
    }

    fn insert_chars(&mut self, count: usize) {
        let count = count.min(self.cols); let row = self.cursor_row; let col = self.cursor_col;
        let line = &mut self.active_buffer_mut().rows[row];
        for _ in 0..count { line.insert(col, TerminalCell::default()); line.pop(); }
    }

    fn insert_lines(&mut self, count: usize) {
        let count = count.min(self.rows - self.cursor_row); let blank = self.active_buffer().blank_row(self.cols); let row = self.cursor_row;
        let buffer = self.active_buffer_mut(); for _ in 0..count { buffer.rows.insert(row, blank.clone()); buffer.rows.pop(); }
    }

    fn delete_lines(&mut self, count: usize) {
        let count = count.min(self.rows - self.cursor_row); let blank = self.active_buffer().blank_row(self.cols); let row = self.cursor_row;
        let buffer = self.active_buffer_mut(); for _ in 0..count { buffer.rows.remove(row); buffer.rows.push(blank.clone()); }
    }

    fn dispatch_osc(&mut self, raw: &[u8]) {
        let text = String::from_utf8_lossy(raw);
        let mut parts = text.splitn(2, ';');
        match parts.next().unwrap_or_default() {
            "0" | "1" | "2" => self.title = Some(parts.next().unwrap_or_default().to_string()),
            _ => {}
        }
    }

    pub fn resize(&mut self, cols: usize, rows: usize) {
        let cols = cols.max(1); let rows = rows.max(1);
        for buffer in [&mut self.main, &mut self.alternate] {
            buffer.rows.resize_with(rows, || vec![TerminalCell::default(); cols]);
            for row in &mut buffer.rows { row.resize(cols, TerminalCell::default()); }
        }
        self.cols = cols; self.rows = rows; self.cursor_col = self.cursor_col.min(cols - 1); self.cursor_row = self.cursor_row.min(rows - 1); self.dirty = true;
    }

    pub fn snapshot(&self) -> TerminalSnapshot {
        TerminalSnapshot { cols: self.cols, rows: self.rows, cells: self.active_buffer().rows.clone(), cursor_col: self.cursor_col, cursor_row: self.cursor_row, cursor_visible: self.modes.cursor_visible, title: self.title.clone(), alternate_screen: self.modes.alternate_screen, scrollback_lines: self.active_buffer().scrollback.len() }
    }

    pub fn take_dirty(&mut self) -> bool { let dirty = self.dirty; self.dirty = false; dirty }
}

fn utf8_char_width(byte: u8) -> usize {
    if byte < 0x80 { 1 } else if byte & 0xe0 == 0xc0 { 2 } else if byte & 0xf0 == 0xe0 { 3 } else if byte & 0xf8 == 0xf0 { 4 } else { 1 }
}

#[derive(Clone)]
pub struct TerminalManager {
    terminals: Arc<Mutex<HashMap<String, TerminalState>>>,
}

impl TerminalManager {
    pub fn new() -> Self { Self { terminals: Arc::new(Mutex::new(HashMap::new())) } }

    pub fn create(&self, pane_id: &str, cols: usize, rows: usize, scrollback: usize) {
        let mut terminals = self.terminals.lock().expect("terminal manager lock poisoned");
        terminals.entry(pane_id.to_string()).or_insert_with(|| TerminalState::new(cols, rows, scrollback.max(DEFAULT_SCROLLBACK)));
    }

    pub fn process_bytes(&self, pane_id: &str, bytes: &[u8]) {
        let mut terminals = self.terminals.lock().expect("terminal manager lock poisoned");
        if let Some(terminal) = terminals.get_mut(pane_id) { terminal.process_bytes(bytes); }
    }

    pub fn resize(&self, pane_id: &str, cols: usize, rows: usize) {
        if let Some(terminal) = self.terminals.lock().expect("terminal manager lock poisoned").get_mut(pane_id) { terminal.resize(cols, rows); }
    }

    pub fn snapshot(&self, pane_id: &str) -> Option<TerminalSnapshot> { self.terminals.lock().expect("terminal manager lock poisoned").get(pane_id).map(TerminalState::snapshot) }

    pub fn close(&self, pane_id: &str) { self.terminals.lock().expect("terminal manager lock poisoned").remove(pane_id); }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row_text(snapshot: &TerminalSnapshot, row: usize) -> String { snapshot.cells[row].iter().map(|cell| cell.ch.as_str()).collect() }

    #[test]
    fn parses_text_and_cursor_movement() {
        let mut terminal = TerminalState::new(10, 3, 10);
        terminal.process_bytes(b"abc\x1b[2DX");
        assert_eq!(row_text(&terminal.snapshot(), 0), "aXc       ");
    }

    #[test]
    fn parses_sgr_and_osc_title() {
        let mut terminal = TerminalState::new(10, 3, 10);
        terminal.process_bytes(b"\x1b]2;OpTerm\x07\x1b[31;1mR");
        let snapshot = terminal.snapshot();
        assert_eq!(snapshot.title.as_deref(), Some("OpTerm"));
        assert_eq!(snapshot.cells[0][0].fg, TerminalColor::Indexed(1));
        assert!(snapshot.cells[0][0].attrs.bold);
    }

    #[test]
    fn scrollback_is_bounded() {
        let mut terminal = TerminalState::new(4, 2, 2);
        terminal.process_bytes(b"1\n2\n3\n4\n5\n");
        assert!(terminal.snapshot().scrollback_lines <= 2);
    }
}
