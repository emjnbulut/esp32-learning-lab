enum State { IDLE, RUN = 5, STOP };
enum class Mode : byte { Slow, Fast };
struct Point { int x; int y; };
struct Led { byte pin; unsigned long every; bool on; char name[6]; Point at; };
typedef struct { int id; float value; } Reading;
Led leds[] = { {2, 500, false, "red", {1, 2}}, {3, 250UL, true, "blue", {3, 4}} };
const int LED_COUNT = sizeof(leds) / sizeof(leds[0]);
int grid[3][4] = { {1, 2, 3, 4}, {5, 6}, {9} };
const byte SHAPES[2][8] = { {B00111100, B01000010}, {0xFF, 0x81, 0xBD} };
char keys[2][3] = { {'1', '2', 'A'}, {'4', '5', 'B'} };
int flat[2][3] = {1, 2, 3, 4, 5, 6};
const char* names[] = {"zero", "one", "two"};
State state = IDLE;
Mode mode = Mode::Fast;
int counter() { static int n = 10; n += 5; return n; }
void swap(int &a, int &b) { int t = a; a = b; b = t; }
int sum(const int list[], int n) { int s = 0; for (int i = 0; i < n; i++) s += list[i]; return s; }
int rowSum(int m[][4], int row) { int s = 0; for (int i = 0; i < 4; i++) s += m[row][i]; return s; }
void move(Point &p, int dx, int dy = 1) { p.x += dx; p.y += dy; }
Point add(Point a, Point b) { a.x += b.x; a.y += b.y; return a; }
void clear(int *list, int n) { for (int i = 0; i < n; i++) list[i] = -1; }
void bump(Led *l) { l->every += 1; l->at.x *= 2; }
void setup() {
  Serial.begin(115200);
  Serial.println(LED_COUNT); Serial.println(sizeof(Led)); Serial.println(sizeof(grid)); Serial.println(sizeof(Point)); Serial.println(sizeof(leds[0].name));
  for (int i = 0; i < LED_COUNT; i++) { Serial.print(leds[i].pin); Serial.print(' '); Serial.print(leds[i].every); Serial.print(' '); Serial.print(leds[i].on); Serial.print(' '); Serial.print(leds[i].name); Serial.print(' '); Serial.println(leds[i].at.y); }
  Point p = {3, 4}; Point q = p; q.x = 10; Serial.println(p.x); Serial.println(q.x); move(p, 5); move(p, 1, 1); Serial.println(p.x); Serial.println(p.y);
  Point r = add(p, q); Serial.println(r.x); Serial.println(p.x); leds[1].at = r; leds[0] = leds[1]; leds[1].at.x = 99; Serial.println(leds[0].at.x); Serial.println(leds[0].name);
  bump(&leds[0]); Serial.println(leds[0].every); Serial.println(leds[0].at.x);
  int a = 1, b = 2; swap(a, b); Serial.println(a); int list[] = {4, 5, 6}; swap(list[0], list[2]); Serial.println(list[0]); Serial.println(sum(list, 3)); clear(list, 2); Serial.println(sum(list, 3));
  for (int r = 0; r < 3; r++) { for (int c = 0; c < 4; c++) { Serial.print(grid[r][c]); Serial.print(','); } Serial.println(rowSum(grid, r)); }
  Serial.println(SHAPES[1][2], BIN); Serial.println(SHAPES[0][7]); Serial.println(keys[1][2]); Serial.println(flat[1][0]); Serial.println(names[2]); Serial.println(names[1][0]);
  counter(); counter(); Serial.println(counter());
  Serial.println(state); state = STOP; Serial.println(state); state = (State)(state - 1); Serial.println(state == RUN); Serial.println((int)mode); if (mode == Mode::Fast) Serial.println("fast"); Serial.println(sizeof(mode));
  Reading rd = {7, 21.5}; rd.value += 0.25; Serial.println(rd.value); Reading many[3]; many[1] = rd; Serial.println(many[1].id);
  for (int v : list) Serial.print(v); Serial.println(); for (auto &l : leds) { l.pin += 10; } Serial.println(leds[1].pin); for (const auto &row : SHAPES) Serial.println(row[0]);
  int zero[5] = {}; int part[5] = {1}; Serial.println(zero[3] + part[0] + part[4]); auto x = 3.7; auto y = 40000; Serial.println(x); Serial.println(y);
  int &alias = grid[0][1]; alias = 77; Serial.println(grid[0][1]); Led &l = leds[1]; l.on = false; Serial.println(leds[1].on);
  delay(200);
}
void loop() {}
