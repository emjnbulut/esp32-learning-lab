int depth = 0;
long factorial(int n) { if (n <= 1) return 1; return n * factorial(n - 1); }
int fib(int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
bool isPrime(int n) { if (n < 2) return false; for (int i = 2; i * i <= n; i++) if (n % i == 0) return false; return true; }
int gcd(int a, int b) { while (b) { int t = a % b; a = b; b = t; } return a; }
const char* grade(int p) { switch (p / 10) { case 10: case 9: return "A"; case 8: return "B"; case 7: { return "C"; } default: if (p < 0) return "?"; return "F"; } }
bool side(int v) { depth++; return v > 0; }
void setup() {
  Serial.begin(115200);
  Serial.println(factorial(7)); Serial.println(factorial(10)); Serial.println(fib(12)); for (int i = 0; i < 30; i++) if (isPrime(i)) { Serial.print(i); Serial.print(' '); } Serial.println(); Serial.println(gcd(84, 36));
  Serial.println(grade(95)); Serial.println(grade(81)); Serial.println(grade(70)); Serial.println(grade(12)); Serial.println(grade(-50));
  int i = 0; while (true) { i++; if (i == 3) continue; if (i > 6) break; Serial.print(i); } Serial.println(); do { i -= 2; } while (i > 0); Serial.println(i);
  for (int a = 0, b = 10; a < b; a += 3, b--) { Serial.print(a); Serial.print('/'); Serial.print(b); Serial.print(' '); } Serial.println();
  if (side(-1) && side(1)) Serial.println("no"); if (side(1) || side(1)) Serial.println(depth); int x = 5; x += x++ * 2; Serial.println(x); int y = (x > 3) ? (x < 10 ? 1 : 2) : 3; Serial.println(y);
  for (int r = 0; r < 3; r++) { for (int c = 0; c < 3; c++) { if (c == r) break; Serial.print(r * 10 + c); Serial.print(' '); } } Serial.println();
  int arr[5]; for (int k = 0; k < 5; k++) arr[k] = k * k; int m = arr[0]; for (int k = 1; k < 5; k++) if (arr[k] > m) m = arr[k]; Serial.println(m); for (int k = 0; k < 4; k++) for (int j = 0; j < 4 - k; j++) if (arr[j] < arr[j + 1]) { int t = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = t; } for (int k = 0; k < 5; k++) { Serial.print(arr[k]); Serial.print(' '); } Serial.println();
  switch (x) { case 1: Serial.println("one"); case 15: Serial.println("fifteen"); case 16: Serial.println("sixteen"); break; case 17: Serial.println("17"); } char cmd = 'b'; switch (cmd) { case 'a': Serial.println("a!"); break; case 'b': Serial.println("b!"); break; }
  unsigned long start = 4294967290UL; unsigned long now = 10; Serial.println(now - start); unsigned int us = 65530; us += 10; Serial.println(us); byte bb = 0; bb--; Serial.println(bb); int8_t sb = 127; sb++; Serial.println(sb); Serial.println(5 / 2 * 2.0); Serial.println(5 / 2.0 * 2); Serial.println((float)5 / 2);
  delay(300);
}
void loop() {}
