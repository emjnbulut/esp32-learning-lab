char line[17];
char big[40];
void setup() {
  Serial.begin(115200);
  int t = 23; float h = 48.6; unsigned long ms = 123456UL; long neg = -70000L; unsigned int u = 60000; byte b = 200; char c = 'x';
  sprintf(line, "T:%d H:%d", t, (int)h); Serial.println(line);
  sprintf(line, "%02d:%02d:%02d", 7, 5, 9); Serial.println(line);
  sprintf(line, "%5d|%-5d|", 42, 42); Serial.println(line);
  sprintf(line, "%05d %x %X", -42, 255, 255); Serial.println(line);
  sprintf(big, "%lu %ld %u %c %s %%", ms, neg, u, c, "abc"); Serial.println(big);
  sprintf(big, "%d %d", ms, 5); Serial.println(big);
  sprintf(big, "%u %i %+d %o", b, -5, 7, 8); Serial.println(big);
  sprintf(big, "%.1f", h); Serial.println(big);
  sprintf(big, "[%8s][%-8s][%.2s]", "ab", "cd", "efg"); Serial.println(big);
  sprintf(big, "%04X %lx %3d%%", 0xBE, 0x123456L, 7); Serial.println(big);
  int n = snprintf(line, sizeof(line), "This text is far too long"); Serial.println(line); Serial.println(n);
  dtostrf(h, 6, 2, line); Serial.println(line);
  dtostrf(-3.14159, 8, 3, line); Serial.println(line);
  dtostrf(3.14159, -8, 1, line); Serial.print(line); Serial.println("|");
  dtostrf(0.5, 1, 0, line); Serial.println(line);
  dtostrf(1.5, 1, 0, line); Serial.println(line);
  dtostrf(2.5, 1, 0, line); Serial.println(line);
  itoa(255, line, 16); Serial.println(line); itoa(-255, line, 10); Serial.println(line); itoa(-1, line, 2); Serial.println(line); ltoa(123456L, line, 10); Serial.println(line); utoa(60000U, line, 10); Serial.println(line);
  Serial.print(1); Serial.print('\t'); Serial.print(2.0); Serial.print(F(" flash ")); Serial.println();
  Serial.write(72); Serial.write('i'); Serial.write("!\n"); byte arr[] = {65, 66, 67}; Serial.write(arr, 3); Serial.println();
  Serial.println(line[0]); Serial.println(line[0] + 0); Serial.println((int)line[1]);
  size_t k = Serial.println("abc"); Serial.println(k); Serial.println(Serial.print("")); Serial.println(Serial.print(12345));
  delay(100);
}
void loop() {}
