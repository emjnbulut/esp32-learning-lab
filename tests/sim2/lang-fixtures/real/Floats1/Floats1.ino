volatile float vals[] = {0.1, 0.25, 1.005, 2.675, 99.995, 123.456, 1000.5, 65535.5, 123456.7, 1e-3, 9.999, 3.3, 5.0, 0.7, 1234.5678, 8388608.0, 4294967000.0};
void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 17; i++) { float f = vals[i]; Serial.print(f); Serial.print(' '); Serial.print(f, 1); Serial.print(' '); Serial.print(f, 4); Serial.print(' '); Serial.print(f, 6); Serial.print(' '); Serial.print(String(f, 3)); Serial.print(' '); Serial.print(f * 9 / 5 + 32); Serial.print(' '); Serial.print((int)f); Serial.print(' '); Serial.println((long)(f * 100)); }
  int raw = 512; float volt = raw * 5.0 / 1023.0; Serial.println(volt, 3); float c = (volt - 0.5) * 100; Serial.println(c); float r = 10000.0 * (1023.0 / raw - 1.0); Serial.println(r); float k = 1.0 / (log(r / 10000.0) / 3950 + 1.0 / 298.15) - 273.15; Serial.println(k); Serial.println(raw / 1023 * 5); Serial.println(raw * 5 / 1023); long d = 1160; Serial.println(d * 0.034 / 2); Serial.println(d / 58); Serial.println(d / 29 / 2); Serial.println(int(volt * 100) / 100.0);
  float sum = 0; for (int i = 0; i < 10; i++) sum += 0.1; Serial.println(sum, 8); Serial.println(sum == 1.0); Serial.println(0.1 + 0.2 == 0.3); Serial.println(fmod(7.5, 2)); Serial.println(floor(-2.5)); Serial.println(ceil(2.1)); Serial.println(sqrt(-1)); Serial.println(1 / 3); Serial.println(1 / 3.0f, 10); Serial.println(max(3, 7.5)); Serial.println(min(-2, 4)); Serial.println(abs(-2.5)); Serial.println(constrain(5.5, 0, 5)); Serial.println(radians(180), 4); Serial.println(degrees(PI / 2)); byte pct = 0.299 * 255; Serial.println(pct); int neg = -3.9; Serial.println(neg);
  delay(300);
}
void loop() {}
