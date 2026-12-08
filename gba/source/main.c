#include <gba.h>
#include <stdint.h>
#include <stdbool.h>

#define SCREEN_W 240
#define SCREEN_H 160
#define VRAM ((volatile uint16_t *)0x06000000)
#define SAVE_RAM ((volatile uint8_t *)0x0E000000)
#define SAVE_MAGIC 0x4B
#define GRID_SIZE 10
#define CELL_SIZE 9
#define GRID_X 78
#define GRID_Y 48
#define COLOR(r, g, b) ((uint16_t)(((r) >> 3) | (((g) >> 3) << 5) | (((b) >> 3) << 10)))
#define C_BG COLOR(19, 17, 26)
#define C_PANEL COLOR(48, 39, 43)
#define C_STONE COLOR(91, 77, 70)
#define C_LINE COLOR(145, 122, 91)
#define C_GOLD COLOR(240, 190, 83)
#define C_TEXT COLOR(242, 226, 190)
#define C_MUTED COLOR(155, 143, 126)
#define C_FILL COLOR(191, 123, 53)
#define C_CROSS COLOR(95, 76, 69)
#define C_CURSOR COLOR(255, 236, 128)
#define C_GREEN COLOR(103, 169, 105)

typedef enum { CELL_UNKNOWN = 0, CELL_FILLED = 1, CELL_CROSSED = 2 } CellState;
typedef enum { SCREEN_TITLE, SCREEN_GAME, SCREEN_PAUSE, SCREEN_VICTORY } ScreenState;

static const uint16_t puzzle[GRID_SIZE] = {
    0x0180, 0x03C0, 0x07E0, 0x0FF0, 0x1FF8,
    0x3FFC, 0x7FFE, 0x7FFE, 0x3FFC, 0x1FF8
};
static CellState board[GRID_SIZE][GRID_SIZE];
static ScreenState screen = SCREEN_TITLE;
static int cursor_x = 0, cursor_y = 0, mistakes = 0, solved_count = 0;
static bool has_save = false;

/* Compact 3x5 uppercase font: digits followed by A-Z. */
static const uint8_t font[36][5] = {
    {7,5,5,5,7}, {2,6,2,2,7}, {7,1,7,4,7}, {7,1,7,1,7},
    {5,5,7,1,1}, {7,4,7,1,7}, {7,4,7,5,7}, {7,1,1,1,1},
    {7,5,7,5,7}, {7,5,7,1,7},
    {7,5,7,5,5}, {6,5,6,5,6}, {7,4,4,4,7}, {6,5,5,5,6},
    {7,4,6,4,7}, {7,4,6,4,4}, {7,4,5,5,7}, {5,5,7,5,5},
    {7,2,2,2,7}, {1,1,1,5,7}, {5,5,6,5,5}, {4,4,4,4,7},
    {5,7,7,5,5}, {5,7,7,7,5}, {7,5,5,5,7}, {7,5,7,4,4},
    {7,5,5,7,1}, {7,5,7,6,5}, {7,4,7,1,7}, {7,2,2,2,2},
    {5,5,5,5,7}, {5,5,5,5,2}, {5,5,7,7,5}, {5,5,2,5,5},
    {5,5,2,2,2}, {7,1,2,4,7}
};

static void clear_screen(uint16_t color) {
    for (int i = 0; i < SCREEN_W * SCREEN_H; i++) VRAM[i] = color;
}
static void rect(int x, int y, int w, int h, uint16_t color) {
    if (w <= 0 || h <= 0) return;
    for (int row = 0; row < h; row++)
        for (int col = 0; col < w; col++)
            if (x + col >= 0 && x + col < SCREEN_W && y + row >= 0 && y + row < SCREEN_H)
                VRAM[(y + row) * SCREEN_W + x + col] = color;
}
static void frame(int x, int y, int w, int h, uint16_t color) {
    rect(x, y, w, 1, color); rect(x, y + h - 1, w, 1, color);
    rect(x, y, 1, h, color); rect(x + w - 1, y, 1, h, color);
}
static int glyph_index(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'A' && c <= 'Z') return 10 + c - 'A';
    return -1;
}
static void draw_text(int x, int y, const char *text, uint16_t color, int scale) {
    while (*text) {
        int index = glyph_index(*text++);
        if (index >= 0)
            for (int row = 0; row < 5; row++)
                for (int col = 0; col < 3; col++)
                    if (font[index][row] & (1u << (2 - col)))
                        rect(x + col * scale, y + row * scale, scale, scale, color);
        x += 4 * scale;
    }
}
static void draw_number(int x, int y, int value, uint16_t color) {
    char digits[8]; int count = 0;
    if (value == 0) digits[count++] = '0';
    while (value > 0 && count < 7) { digits[count++] = (char)('0' + value % 10); value /= 10; }
    for (int i = count - 1; i >= 0; i--) {
        char one[2] = {digits[i], 0}; draw_text(x, y, one, color, 1); x += 4;
    }
}
static int get_clues(uint16_t bits, int output[GRID_SIZE]) {
    int count = 0, run = 0;
    for (int i = 0; i < GRID_SIZE; i++) {
        bool filled = (bits & (1u << (GRID_SIZE - 1 - i))) != 0;
        if (filled) run++;
        else if (run > 0) { output[count++] = run; run = 0; }
    }
    if (run > 0) output[count++] = run;
    if (count == 0) output[count++] = 0;
    return count;
}
static uint16_t column_bits(int col) {
    uint16_t bits = 0;
    for (int row = 0; row < GRID_SIZE; row++)
        if (puzzle[row] & (1u << (GRID_SIZE - 1 - col)))
            bits |= (uint16_t)(1u << (GRID_SIZE - 1 - row));
    return bits;
}
static void draw_clues(void) {
    int clues[GRID_SIZE];
    for (int row = 0; row < GRID_SIZE; row++) {
        int count = get_clues(puzzle[row], clues), x = 43;
        for (int i = 0; i < count; i++) { draw_number(x, GRID_Y + row * CELL_SIZE + 2, clues[i], C_TEXT); x += 7; }
    }
    for (int col = 0; col < GRID_SIZE; col++) {
        int count = get_clues(column_bits(col), clues), y = GRID_Y - count * 6 - 2;
        for (int i = 0; i < count; i++) draw_number(GRID_X + col * CELL_SIZE + 2, y + i * 6, clues[i], C_TEXT);
    }
}
static void draw_board(void) {
    rect(GRID_X - 2, GRID_Y - 2, GRID_SIZE * CELL_SIZE + 4, GRID_SIZE * CELL_SIZE + 4, C_LINE);
    rect(GRID_X, GRID_Y, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE, C_STONE);
    for (int row = 0; row < GRID_SIZE; row++) for (int col = 0; col < GRID_SIZE; col++) {
        int x = GRID_X + col * CELL_SIZE + 1, y = GRID_Y + row * CELL_SIZE + 1;
        rect(x, y, CELL_SIZE - 2, CELL_SIZE - 2, C_PANEL);
        if (board[row][col] == CELL_FILLED) {
            rect(x + 1, y + 1, CELL_SIZE - 4, CELL_SIZE - 4, C_FILL);
            rect(x + 2, y + 2, 2, 2, C_GOLD);
        } else if (board[row][col] == CELL_CROSSED) {
            for (int k = 1; k < CELL_SIZE - 2; k++) {
                rect(x + k, y + k, 1, 1, C_CROSS);
                rect(x + CELL_SIZE - 3 - k, y + k, 1, 1, C_CROSS);
            }
        }
    }
    frame(GRID_X + cursor_x * CELL_SIZE, GRID_Y + cursor_y * CELL_SIZE, CELL_SIZE, CELL_SIZE, C_CURSOR);
}
static void draw_game(void) {
    clear_screen(C_BG);
    rect(0, 0, SCREEN_W, 12, C_PANEL);
    draw_text(7, 3, "PICROSS", C_GOLD, 1);
    draw_text(177, 3, "MINE 01", C_TEXT, 1);
    draw_clues(); draw_board();
    rect(5, 145, 230, 13, C_PANEL);
    draw_text(9, 149, "A FILL B CROSS START MENU", C_TEXT, 1);
    draw_number(216, 149, mistakes, C_GOLD);
}
static void draw_title(void) {
    clear_screen(C_BG); rect(18, 19, 204, 121, C_PANEL); frame(18, 19, 204, 121, C_LINE);
    draw_text(69, 37, "DWARF PICROSS", C_GOLD, 2);
    draw_text(65, 63, "THE FORGE OF LOGIC", C_TEXT, 1);
    rect(48, 84, 144, 1, C_LINE);
    draw_text(62, 101, "PRESS START", C_GREEN, 1);
    draw_text(72, 119, "A NEW ADVENTURE", C_MUTED, 1);
}
static void draw_pause(void) {
    draw_game(); rect(55, 59, 130, 42, C_PANEL); frame(55, 59, 130, 42, C_GOLD);
    draw_text(91, 69, "PAUSED", C_GOLD, 2); draw_text(70, 88, "START RESUME", C_TEXT, 1);
}
static void draw_victory(void) {
    draw_game(); rect(43, 58, 154, 46, C_PANEL); frame(43, 58, 154, 46, C_GOLD);
    draw_text(81, 67, "WELL DONE", C_GREEN, 2); draw_text(64, 88, "START NEXT FLOOR", C_TEXT, 1);
}
static bool is_complete(void) {
    for (int row = 0; row < GRID_SIZE; row++) for (int col = 0; col < GRID_SIZE; col++) {
        if (board[row][col] == CELL_UNKNOWN) return false;
        bool expected = (puzzle[row] & (1u << (GRID_SIZE - 1 - col))) != 0;
        if ((board[row][col] == CELL_FILLED) != expected) return false;
    }
    return true;
}
static void save_game(void) {
    SAVE_RAM[0] = SAVE_MAGIC;
    SAVE_RAM[1] = (uint8_t)solved_count;
    SAVE_RAM[2] = (uint8_t)mistakes;
    for (int row = 0; row < GRID_SIZE; row++) {
        for (int col = 0; col < GRID_SIZE; col++) {
            int offset = 3 + row * 3 + col / 4;
            int shift = (col % 4) * 2;
            uint8_t packed = SAVE_RAM[offset];
            packed = (uint8_t)((packed & ~(3u << shift)) | ((uint8_t)board[row][col] << shift));
            SAVE_RAM[offset] = packed;
        }
    }
    has_save = true;
}
static void load_game(void) {
    if (SAVE_RAM[0] != SAVE_MAGIC) return;
    has_save = true;
    solved_count = SAVE_RAM[1];
    mistakes = SAVE_RAM[2];
    for (int row = 0; row < GRID_SIZE; row++) {
        for (int col = 0; col < GRID_SIZE; col++) {
            int offset = 3 + row * 3 + col / 4;
            int shift = (col % 4) * 2;
            board[row][col] = (CellState)((SAVE_RAM[offset] >> shift) & 3);
            if (board[row][col] > CELL_CROSSED) board[row][col] = CELL_UNKNOWN;
        }
    }
}
static void reset_board(void) {
    for (int row = 0; row < GRID_SIZE; row++)
        for (int col = 0; col < GRID_SIZE; col++) board[row][col] = CELL_UNKNOWN;
    cursor_x = 0; cursor_y = 0; mistakes = 0; save_game();
}
static void next_floor(void) { solved_count++; reset_board(); screen = SCREEN_GAME; }
static void handle_game_input(uint16_t keys) {
    if (keys & KEY_UP) cursor_y = (cursor_y + GRID_SIZE - 1) % GRID_SIZE;
    if (keys & KEY_DOWN) cursor_y = (cursor_y + 1) % GRID_SIZE;
    if (keys & KEY_LEFT) cursor_x = (cursor_x + GRID_SIZE - 1) % GRID_SIZE;
    if (keys & KEY_RIGHT) cursor_x = (cursor_x + 1) % GRID_SIZE;
    bool expected = (puzzle[cursor_y] & (1u << (GRID_SIZE - 1 - cursor_x))) != 0;
    if (keys & KEY_A) { board[cursor_y][cursor_x] = CELL_FILLED; if (!expected) mistakes++; }
    if (keys & KEY_B) { board[cursor_y][cursor_x] = CELL_CROSSED; if (expected) mistakes++; }
    if (keys & KEY_START) screen = SCREEN_PAUSE;
    if (keys & KEY_SELECT) reset_board();
    if (is_complete()) screen = SCREEN_VICTORY;
    save_game();
}
int main(void) {
    irqInit(); irqEnable(IRQ_VBLANK); SetMode(MODE_3 | BG2_ENABLE); load_game();
    while (1) {
        VBlankIntrWait();
        uint16_t keys = keysDown();
        switch (screen) {
            case SCREEN_TITLE:
                draw_title();
                if (keys & KEY_START) { screen = SCREEN_GAME; if (!has_save) reset_board(); }
                break;
            case SCREEN_GAME:
                handle_game_input(keys); draw_game(); break;
            case SCREEN_PAUSE:
                draw_pause();
                if (keys & KEY_START) screen = SCREEN_GAME;
                if (keys & KEY_B) screen = SCREEN_TITLE;
                break;
            case SCREEN_VICTORY:
                draw_victory();
                if (keys & (KEY_START | KEY_A)) next_floor();
                if (keys & KEY_B) screen = SCREEN_TITLE;
                break;
        }
    }
    return 0;
}