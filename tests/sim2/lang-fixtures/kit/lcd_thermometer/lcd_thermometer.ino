#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

#define DHTPIN 7
#define DHTTYPE DHT11

DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);

byte degree[8] = {
  B00110,
  B01001,
  B01001,
  B00110,
  B00000,
  B00000,
  B00000,
  B00000
};

char line[17];
float lowest = 100, highest = -100;

void setup() {
  Serial.begin(9600);
  dht.begin();
  lcd.init();
  lcd.backlight();
  lcd.createChar(1, degree);
  lcd.setCursor(0, 0);
  lcd.print(F("Thermometer"));
  delay(1000);
  lcd.clear();
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    Serial.println("Sensor error");
    delay(2000);
    return;
  }
  lowest = min(lowest, t);
  highest = max(highest, t);

  char number[7];
  dtostrf(t, 4, 1, number);
  sprintf(line, "T:%s\1C H:%d%%", number, (int)h);
  lcd.setCursor(0, 0);
  lcd.print(line);
  lcd.setCursor(0, 1);
  lcd.print(lowest, 1);
  lcd.print(" .. ");
  lcd.print(highest, 1);
  Serial.println(line);
  delay(2000);
}
