volatile byte b1 = 200; volatile byte b2 = 7;
volatile int8_t s1 = -5; volatile int8_t s2 = 100;
volatile int i1 = 1234; volatile int i2 = -321; volatile int i3 = 30000;
volatile unsigned int u1 = 65000; volatile unsigned int u2 = 12;
volatile long l1 = -123456; volatile long l2 = 98765;
volatile unsigned long ul1 = 4000000000; volatile unsigned long ul2 = 77;
volatile float f1 = 2.75; volatile float f2 = -13.4;
volatile bool t1 = 1; volatile bool t0 = 0;
volatile char c1 = 'a'; volatile char c2 = -20;
void part0() {
  Serial.println(((ul1 % ul1) * (100.0f < u1 ? l2 : l2)));
  Serial.println(((u2 / f2) + (i1 + 0.1)));
  { float x = ((s1 >> 0) | (ul2 << 1)); Serial.println(x); }
  Serial.println((bool)(char)(7 + f1));
  { float x = 2.75; x += (c1 & u2); x++; Serial.println(x); }
  Serial.println(((!(f1 < t1 ? 2 : 5U)) ^ ((i3 < b2) - (3 | b2))));
  Serial.println((100UL ^ 255));
  Serial.println(((1000 > 'A') ^ (7 + l2)));
  Serial.println((byte)((255 - 2.5) + (3 + 2.5)));
  { long x = ((t1 | l2) + (-t1)); Serial.println(x); }
  Serial.println(((f2 + f2) / (100.0f * f2)));
  { char x = ((-i3) < (10 * u2) ? (c1 <= b2) : (!3)); Serial.println(x); }
  { byte x = 200; x -= u2; x++; Serial.println(x); }
  Serial.println(((int)3 | (f2 <= 2.5)));
  Serial.println((((2 == c1 ? 0xFF00 : u1) & (-s1)) > ((2.5 != i2) * (f1 < s1 ? c2 : 5U))));
  Serial.println(((b2 / 2.5) != (f2 * f2)));
  Serial.println((s1 - s2));
  Serial.println(((0x7F > s2) - (b2 | ul2)));
  Serial.println(('A' / b2));
  { char x = 'a'; x ^= i1; x++; Serial.println(x); }
  Serial.println((((s1 ^ 3) - (2 << 7)) > ((c2 + ul2) * (c2 >> 0)) ? ((70000L & i3) != (l2 < 100.0f ? i1 : c2)) : ((i1 % s2) != (3 * 40000))));
  { int x = 1234; x <<= ul2; x++; Serial.println(x); }
  { byte x = ((2.5 + 100.0f) == (b1 ^ u1)); Serial.println(x); }
  Serial.println((!(unsigned int)c2));
  Serial.println((~(char)(100UL | c1)));
  { long x = ((c1 + u1) < (l2 + f1)); Serial.println(x); }
  Serial.println((~(-(s1 - s1))));
  Serial.println((((u2 << 0) + (0xFF00 + f1)) == (int8_t)(i3 / ul1) ? (('A' != b2) <= (u1 + 100UL) ? (-u1) : (l1 | c2)) : ((byte)l1 / c2)));
  Serial.println((long)((2.5 - f2) - (s2 + f2)));
  { int x = ((s1 << 6) % c2); Serial.println(x); }
  { unsigned long x = (byte)(ul1 + f2); Serial.println(x); }
  { int8_t x = -5; x -= i1; x++; Serial.println(x); }
  { float x = 2.75; x -= (l1 - ul2); x++; Serial.println(x); }
  { int x = 1234; x /= 3; x++; Serial.println(x); }
  Serial.println(((i2 ^ 255) + (100.0f / 0.1)));
  Serial.println(((0x7F > c1 ? b2 : t1) % c1));
  { long x = -123456; x %= i1; x++; Serial.println(x); }
  Serial.println(((~(10 * s2)) % i3));
  { unsigned long x = 4000000000; x >>= b2; x++; Serial.println(x); }
  { char x = 'a'; x >>= i1; x++; Serial.println(x); }
}
void part1() {
  Serial.println((l2 << 6));
  Serial.println((((f2 - f1) * (f1 + 0.1)) / ((s2 * f1) - (s2 + 100.0f))));
  Serial.println((((f2 >= b2) << 4) - ((l1 > 5U) & (unsigned long)2.5)));
  Serial.println((bool)((l2 / 0.1) * (ul1 / f2)));
  Serial.println(((t1 * 5U) - (100UL + i1)));
  Serial.println((((u1 - 'A') < (s2 / b2) ? (l1 & 5U) : (5U << 3)) * ((70000L ^ c1) - (100UL < f2))));
  { unsigned long x = 4000000000; x %= i1; x++; Serial.println(x); }
  { long x = -123456; x ^= i1; x++; Serial.println(x); }
  Serial.println((((byte)b2 | (b1 % ul1)) << 0));
  { int x = ((0xFF00 + l1) == (l2 / 0.1)); Serial.println(x); }
  Serial.println((int8_t)((0.1 - f2) / (f2 + f1)));
  { int8_t x = -5; x -= s1; x++; Serial.println(x); }
  Serial.println(((bool)i3 < (long)c2));
  Serial.println(((byte)0x7F * (s2 * f2)));
  { unsigned int x = 65000; x &= ul2; x++; Serial.println(x); }
  { unsigned long x = ((b2 * f1) != (l1 == 0.1 ? 1000 : 255) ? (10 + i2) : (b1 * 2)); Serial.println(x); }
  { int8_t x = -5; x <<= u2; x++; Serial.println(x); }
  Serial.println((((b2 / l1) & (0x7F <= u2)) >> 4));
  { byte x = 200; x += s1; x++; Serial.println(x); }
  Serial.println(((unsigned long)(3 + 0xFF00) << 3));
  Serial.println(((-7) != (100.0f - 100.0f) ? (u2 % c2) : (ul1 >= 10)));
  Serial.println(((f2 <= u2) + (f1 / f1)));
  Serial.println((((l1 | 100UL) - (u2 * 0.1)) + ((ul2 ^ u2) / (3 - f2))));
  Serial.println((s1 - f1));
  Serial.println(((7 < 100.0f ? s1 : ul1) - (2 / u2)));
  { char x = 'a'; x &= 7L; x++; Serial.println(x); }
  Serial.println((100.0f - 2.5));
  Serial.println((((unsigned int)u1 + (!c2)) != ((0.1 == 3 ? ul2 : b1) >> 2) ? ((7 & ul2) * (i2 - c1)) : (-(3 << 3))));
  Serial.println(((100.0f - 100.0f) < (u1 + 5U)));
  Serial.println((int)(b1 & s1));
  Serial.println(((u2 - c1) + (~40000)));
  Serial.println(((0xFF00 & b2) >> 1));
  { int8_t x = -5; x /= s1; x++; Serial.println(x); }
  Serial.println((0xFF00 ^ 7));
  { unsigned long x = (int8_t)(f1 < b2); Serial.println(x); }
  { char x = ((3 >> 6) <= (u1 << 4)); Serial.println(x); }
  { long x = -123456; x >>= 7L; x++; Serial.println(x); }
  Serial.println((((byte)f2 | (-c2)) <= ((u1 / 2.5) == (100UL * 2.5))));
  Serial.println((!70000L));
  { float x = 2.75; x *= (f1 + 100.0f); x++; Serial.println(x); }
}
void part2() {
  { int x = ((u1 | i3) != (!255) ? (l1 <= t1) : (i3 < c1)); Serial.println(x); }
  { bool x = ((b1 % l1) - (0xFF00 + b2)); Serial.println(x); }
  Serial.println(((!(int8_t)f2) - ((70000L != 2) + (l1 / s2))));
  Serial.println((((i2 + 1000) > (l1 % c1) ? (s1 / u1) : (10 >= b1)) | ((2 << 3) > (f1 - f2))));
  { unsigned long x = ((1000 * c1) << 2); Serial.println(x); }
  { int8_t x = -5; x /= ul2; x++; Serial.println(x); }
  Serial.println((b1 == 10));
  Serial.println((byte)((u2 == 100.0f ? u2 : 100UL) * (l2 << 8)));
  { byte x = 200; x /= i1; x++; Serial.println(x); }
  { int x = 1234; x %= ul2; x++; Serial.println(x); }
  Serial.println((int)(char)u1);
  Serial.println(((10 <= t1) / i2));
  { int x = 1234; x += ul2; x++; Serial.println(x); }
  { char x = ((2 < i3) * (f1 + f1)); Serial.println(x); }
  Serial.println((0x7F - 0x7F));
  Serial.println((((c1 / f2) / (f1 * f1)) == ((i3 == u1) - (i3 / l2))));
  Serial.println(((int)(t1 * i2) & ((f1 <= s1 ? u1 : s1) & (70000L * i3))));
  { byte x = 200; x |= b2; x++; Serial.println(x); }
  { unsigned long x = ((l2 - s1) != (70000L / f1)); Serial.println(x); }
  Serial.println(((int8_t)0.1 & (ul1 - t1)));
  Serial.println((((b2 - ul2) / l2) * ((!c2) == (2 - s1))));
  Serial.println((70000L >> 5));
  Serial.println((!255));
  Serial.println((((int8_t)t1 | (7 - c1)) / ((f1 * 2.5) / (c1 - 0.1))));
  Serial.println((b1 >> 6));
  Serial.println((byte)((t1 >> 4) * (ul2 % l1)));
  { int x = ((0.1 - f1) <= (2 * s2)); Serial.println(x); }
  Serial.println((((byte)255 / (f1 + f1)) + ((ul2 < 1000) + (f1 + 2.5))));
  { unsigned long x = ((b2 / c2) < (t1 <= i3 ? 2 : 7) ? (f2 < ul1) : (i2 * ul2)); Serial.println(x); }
  Serial.println(((3 + ul2) != (-i3)));
  Serial.println((((u2 >> 8) + (c1 / 2.5)) * ((i1 / 2.5) + (5U - f1))));
  Serial.println(((long)b2 * (2 - 0.1)));
  Serial.println(((f2 > f1) * (unsigned int)u2));
  Serial.println((f1 - 100.0f));
  { char x = ((ul1 <= 0x7F ? 3 : i1) / (f2 / f1)); Serial.println(x); }
  Serial.println((((int8_t)i2 - (0xFF00 <= t1)) % c1));
  { byte x = (char)(3 - 100.0f); Serial.println(x); }
  Serial.println(((0.1 - f2) * (u2 * 100.0f)));
  Serial.println((((i3 * f1) - (f2 / f2)) * ((0.1 + 2.5) / (f1 / 2.5))));
  Serial.println((2 != s1));
}
void part3() {
  { byte x = 200; x &= s1; x++; Serial.println(x); }
  { char x = 'a'; x *= u2; x++; Serial.println(x); }
  { byte x = (int8_t)(0.1 - f1); Serial.println(x); }
  { long x = ((100.0f + f2) - (f2 / f2)); Serial.println(x); }
  Serial.println((1000 > 0.1));
  Serial.println((unsigned int)u1);
  { long x = ((2.5 >= b1 ? 40000 : b2) + (l1 == c2 ? l2 : i2)); Serial.println(x); }
  Serial.println(((7 - u1) / u2));
  { bool x = ((t1 >> 0) + (c2 - i3)); Serial.println(x); }
  { byte x = 200; x *= b2; x++; Serial.println(x); }
  Serial.println((((i3 + ul2) + (s1 + l1)) == ((~b1) - (i2 ^ c1))));
  Serial.println((40000 | b1));
  Serial.println(((l1 >> 4) ^ (0xFF00 & 5U)));
  Serial.println((((int8_t)255 / i2) * ((b1 / c2) != (i2 | s2) ? (l1 << 8) : (c1 != f2))));
  Serial.println((((2 + ul1) % l2) % l1));
  { bool x = ((l1 + c1) * (c1 + f1)); Serial.println(x); }
  Serial.println((((~c1) < (f1 * f2) ? (l2 != c1 ? 0xFF00 : u1) : (long)10) < ((i1 >> 0) < (b1 | c1))));
  Serial.println((~((100.0f > ul2 ? u1 : b1) ^ (ul1 + s2))));
  Serial.println((u2 << 7));
  Serial.println((((ul2 >> 1) ^ (l1 & ul2)) > (('A' / ul1) < (7 - 'A')) ? ((t1 * 10) >> 3) : (long)(char)l1));
  Serial.println((((5U << 1) <= (u2 * 0x7F)) - ((f2 / f2) * (0.1 - f2))));
  { long x = (bool)(u2 - 10); Serial.println(x); }
  Serial.println((0.1 - f1));
  Serial.println((u1 << 3));
  { unsigned int x = 65000; x <<= ul2; x++; Serial.println(x); }
  Serial.println(((ul2 >= f1 ? c1 : l2) << 0));
  Serial.println((c2 < ul1 ? i1 : u2));
  { long x = -123456; x /= b2; x++; Serial.println(x); }
  Serial.println((i2 / 100.0f));
  { int x = ((i1 >> 1) >> 0); Serial.println(x); }
  { int x = 1234; x &= i1; x++; Serial.println(x); }
  Serial.println((c1 + f1));
  { long x = ((40000 != i3) & (i3 - ul2)); Serial.println(x); }
  Serial.println((c2 - u2));
  { int x = 1234; x += i1; x++; Serial.println(x); }
  Serial.println((((10 < 40000 ? t1 : s2) > (1000 % ul1) ? (l1 - c2) : (c1 % b2)) | ((u2 == 0.1 ? 100UL : 2) < (0xFF00 / t1) ? (f2 < i3) : (i2 * c1))));
  Serial.println((70000L - l2));
  { char x = 'a'; x /= s1; x++; Serial.println(x); }
  Serial.println((((c1 / f2) - (f2 - f2)) / ((0.1 * 100.0f) / (0.1 + 100.0f))));
  { float x = 2.75; x *= (u2 * 0.1); x++; Serial.println(x); }
}
void setup() {
  Serial.begin(115200);
  part0();
  part1();
  part2();
  part3();
  delay(500);
}
void loop() {}
