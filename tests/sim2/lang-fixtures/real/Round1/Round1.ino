volatile float v[] = {21.25, 21.35, 0.25, 0.75, 1.45, 24.95, 99.95, 3.25, 7.125, 5.5, 2.5};
void setup() { Serial.begin(115200); for (int i = 0; i < 11; i++) { Serial.print(v[i], 1); Serial.print(' '); Serial.print(v[i], 0); Serial.print(' '); Serial.print(v[i]); Serial.print(' '); Serial.println(String(v[i], 1)); } delay(100); }
void loop() { }
