char input[32];
char *part;
int parse(char *text, int values[], int maxCount) { int n = 0; char *p = strtok(text, ",; "); while (p != NULL && n < maxCount) { values[n++] = atoi(p); p = strtok(NULL, ",; "); } return n; }
int countLetter(const char *t, char c) { int n = 0; while (*t) { if (*t == c) n++; t++; } return n; }
void reverse(char s[]) { int n = strlen(s); for (int i = 0; i < n / 2; i++) { char t = s[i]; s[i] = s[n - 1 - i]; s[n - 1 - i] = t; } }
void setup() {
  Serial.begin(115200);
  strcpy(input, "10,20;30 -5"); int v[8]; int n = parse(input, v, 8); Serial.println(n); for (int i = 0; i < n; i++) Serial.println(v[i]); Serial.println(input);
  strcpy(input, "abc"); strcat(input, "def"); Serial.println(input); Serial.println(strlen(input)); Serial.println(strcmp(input, "abcdef")); Serial.println(strcmp("a", "b") < 0); Serial.println(strncmp(input, "abcxyz", 3)); reverse(input); Serial.println(input); Serial.println(countLetter("banana", 'a'));
  Serial.println(strchr(input, 'c')); Serial.println(strstr("hello world", "wor")); Serial.println(&input[2]); Serial.println(input + 4); input[3] = '\0'; Serial.println(input); Serial.println(sizeof(input)); 
  char word[] = "xyz"; Serial.println(sizeof(word)); word[1] = toupper(word[1]); Serial.println(word); for (char *p = word; *p; p++) Serial.print((int)*p); Serial.println(); Serial.println(atof("2.5abc")); Serial.println(atol("123456789")); strncpy(input, "abcdefgh", 4); input[4] = 0; Serial.println(input);
  memset(input, 0, sizeof(input)); Serial.println(strlen(input)); memset(input, 'z', 3); Serial.println(input); int src[3] = {1, 2, 3}; int dst[3]; memcpy(dst, src, sizeof(src)); Serial.println(dst[2]); Serial.println(isDigit('5')); Serial.println(isalpha('5') ? "y" : "n"); Serial.println((char)tolower('Q'));
  byte idx = 0; const char msg[] = "Row by row"; for (idx = 0; msg[idx] != '\0'; idx++); Serial.println(idx); char two[2][6] = {"ab", "cde"}; Serial.println(two[1]); Serial.println(strlen(two[0])); two[0][0] = 'X'; Serial.println(two[0]);
  delay(100);
}
void loop() {}
