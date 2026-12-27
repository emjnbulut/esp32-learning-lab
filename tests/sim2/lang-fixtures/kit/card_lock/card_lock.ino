#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 10
#define RST_PIN 9
MFRC522 rfid(SS_PIN, RST_PIN);

byte known[][4] = {
  {0xDE, 0xAD, 0xBE, 0xEF},
  {0x12, 0x34, 0x56, 0x78}
};
const char *owners[] = {"Ada", "Linus"};
const int LED_OK = 3, LED_NO = 4;

int findCard(byte *uid, byte size) {
  if (size != 4) return -1;
  for (unsigned int c = 0; c < sizeof(known) / sizeof(known[0]); c++) {
    bool same = true;
    for (byte i = 0; i < 4; i++) {
      if (uid[i] != known[c][i]) {
        same = false;
        break;
      }
    }
    if (same) return c;
  }
  return -1;
}

void setup() {
  Serial.begin(9600);
  SPI.begin();
  rfid.PCD_Init();
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_NO, OUTPUT);
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  Serial.print("UID:");
  for (byte i = 0; i < rfid.uid.size; i++) {
    Serial.print(rfid.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(rfid.uid.uidByte[i], HEX);
  }
  Serial.println();
  int who = findCard(rfid.uid.uidByte, rfid.uid.size);
  if (who >= 0) {
    Serial.print("Welcome ");
    Serial.println(owners[who]);
    digitalWrite(LED_OK, HIGH);
  } else {
    Serial.println("Unknown card");
    digitalWrite(LED_NO, HIGH);
  }
  delay(300);
  digitalWrite(LED_OK, LOW);
  digitalWrite(LED_NO, LOW);
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
