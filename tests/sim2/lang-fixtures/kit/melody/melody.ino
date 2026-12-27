// Plays a tune from two arrays in flash memory
#include <avr/pgmspace.h>
#define NOTE_G3 196
#define NOTE_A3 220
#define NOTE_B3 247
#define NOTE_C4 262
#define SPEAKER 8

const int melody[] PROGMEM = {NOTE_C4, NOTE_G3, NOTE_G3, NOTE_A3, NOTE_G3, 0, NOTE_B3, NOTE_C4};
const byte noteDurations[] PROGMEM = {4, 8, 8, 4, 4, 4, 4, 4};
const char title[] PROGMEM = "Shave and a haircut";

void setup() {
  Serial.begin(9600);
  char buffer[24];
  strcpy_P(buffer, title);
  Serial.println(buffer);
  int total = 0;
  for (int thisNote = 0; thisNote < 8; thisNote++) {
    int noteDuration = 1000 / pgm_read_byte(&noteDurations[thisNote]);
    int note = pgm_read_word(&melody[thisNote]);
    if (note) tone(SPEAKER, note, noteDuration);
    int pauseBetweenNotes = noteDuration * 1.30;
    delay(pauseBetweenNotes);
    noTone(SPEAKER);
    total += pauseBetweenNotes;
    Serial.print(note);
    Serial.print(thisNote < 7 ? "-" : "\n");
  }
  Serial.println(total);
}

void loop() {
}
