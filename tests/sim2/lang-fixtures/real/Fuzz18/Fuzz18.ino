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
  Serial.println((((~40000) | (70000L + i1)) % i1));
  Serial.println((bool)(s1 <= b2));
  Serial.println(((long)u1 * (70000L <= 10 ? c2 : b1)));
  { byte x = ((100UL < b1 ? ul2 : l1) * (-100UL)); Serial.println(x); }
  Serial.println((((2.5 / 2.5) != (100UL * c1)) % u2));
  { unsigned long x = 4000000000; x |= 7L; x++; Serial.println(x); }
  { int x = ((i2 - 7) * (ul2 < 100.0f ? 2 : i2)); Serial.println(x); }
  Serial.println(((-(t1 <= 2)) + (!(u1 * 1000))));
  Serial.println((f2 <= 2.5 ? l1 : l2));
  { long x = ((s2 + u1) + (f1 + f1)); Serial.println(x); }
  Serial.println((((ul1 * 100.0f) - (f2 / f1)) - ((0x7F ^ ul2) + (f2 + f1))));
  { char x = (unsigned int)(f2 / f2); Serial.println(x); }
  Serial.println((10 != f2));
  { long x = ((f2 + 0.1) - (100.0f * 2.5)); Serial.println(x); }
  { byte x = 200; x |= 7L; x++; Serial.println(x); }
  Serial.println(((70000L < s1 ? ul1 : i3) - (~s2)));
  { unsigned int x = (unsigned long)(bool)b2; Serial.println(x); }
  Serial.println((((i3 % ul1) >> 5) > ((l1 * f2) != (unsigned long)c1)));
  Serial.println((((f2 != i1) ^ (ul2 << 3)) & ((10 + ul1) | (i2 <= 2))));
  Serial.println((~(1000 / b1)));
  Serial.println((0.1 >= i2));
  Serial.println((3 <= 100.0f));
  { byte x = 200; x &= 3; x++; Serial.println(x); }
  Serial.println((((ul2 / b1) * (c1 / b2)) >> 6));
  Serial.println(((-u2) < (100UL + 100UL) ? (2.5 <= 7) : (c1 % i2)));
  { int x = ((b2 * 2.5) * (f1 + 2.5)); Serial.println(x); }
  Serial.println((s2 & 255));
  Serial.println(((l1 / l2) <= (l1 / 0.1) ? (unsigned long)l2 : (70000L + s1)));
  Serial.println((((2.5 > 1000) == (0.1 * 0.1)) * ((10 + 100.0f) * (5U / 0.1))));
  Serial.println((((!u1) & (c2 < 5U ? s2 : l1)) / ul2));
  Serial.println((-i3));
  { unsigned long x = ((i3 & c2) - (2 * f1)); Serial.println(x); }
  Serial.println((100UL >= 100.0f ? i1 : c2));
  Serial.println((((u2 % u1) > (l1 | l1)) >> 0));
  Serial.println(((b2 + f1) / (i3 * 2.5)));
  { byte x = 200; x -= u2; x++; Serial.println(x); }
  { int8_t x = -5; x += b2; x++; Serial.println(x); }
  { unsigned long x = ((i3 + f1) - (l1 + f2)); Serial.println(x); }
  Serial.println(((byte)70000L - (l2 + f2)));
  { char x = ((255 ^ l1) * (b2 / t1)); Serial.println(x); }
}
void part1() {
  Serial.println((0x7F != 40000));
  { bool x = ((unsigned int)l2 + (l2 * 70000L)); Serial.println(x); }
  Serial.println((unsigned int)(i3 + c1));
  { unsigned long x = 4000000000; x |= s1; x++; Serial.println(x); }
  Serial.println(((b1 + 100.0f) - (u2 + f2)));
  { int x = ((bool)u2 >= (!t1)); Serial.println(x); }
  { byte x = 200; x &= u2; x++; Serial.println(x); }
  Serial.println((0xFF00 - 5U));
  { long x = -123456; x |= s1; x++; Serial.println(x); }
  Serial.println((((char)u1 >= ('A' * 0.1) ? (c2 & u2) : (7 != l2)) << 0));
  Serial.println((((5U / 0.1) - (0.1 + 2.5)) + ((2.5 / 0.1) * (ul2 * 2.5))));
  { float x = ((!i2) << 6); Serial.println(x); }
  Serial.println((!1000));
  { unsigned int x = 65000; x |= 3; x++; Serial.println(x); }
  Serial.println((t1 * c1));
  { unsigned int x = 65000; x <<= 3; x++; Serial.println(x); }
  Serial.println((!b2));
  Serial.println(((i3 & 0xFF00) % i1));
  { char x = 'a'; x >>= 3; x++; Serial.println(x); }
  Serial.println((!u2));
  Serial.println(((3 / f2) >= (i1 & 0x7F) ? (!100UL) : (l1 % t1)));
  Serial.println((bool)100.0f);
  Serial.println((s1 << 1));
  Serial.println((int)((s1 - f2) / (f1 / 0.1)));
  { unsigned int x = (unsigned long)(s1 ^ i2); Serial.println(x); }
  { int8_t x = -5; x %= ul2; x++; Serial.println(x); }
  { unsigned long x = 4000000000; x *= i1; x++; Serial.println(x); }
  Serial.println(((-(l1 << 0)) << 5));
  { long x = ((10 * u2) <= (u2 + 0.1) ? (255 >= 0.1 ? s1 : l1) : (u1 << 7)); Serial.println(x); }
  Serial.println((t1 / l1));
  Serial.println(((i3 & u1) == (0.1 + f1) ? (bool)'A' : (ul1 <= i2)));
  Serial.println((((s1 | u1) * (f1 * 100.0f)) * ((100.0f - 2.5) - (i1 / 2.5))));
  { unsigned long x = ((5U & c2) / c2); Serial.println(x); }
  Serial.println(((40000 - 2) >> 5));
  { unsigned int x = 65000; x *= 7L; x++; Serial.println(x); }
  Serial.println((int8_t)((~t1) == (0x7F / 2.5)));
  Serial.println((int8_t)(10 * f1));
  Serial.println((((f2 < f2 ? l2 : 'A') % s1) / ((70000L + 2.5) - (ul2 + 2.5))));
  Serial.println(((byte)2 >> 5));
  Serial.println((('A' + u2) == (l1 + 100.0f) ? (c2 <= ul2) : (c1 >> 4)));
}
void part2() {
  Serial.println(((u1 << 5) == (~t1) ? (u2 / ul1) : (int8_t)255));
  Serial.println(((s2 ^ t1) >> 8));
  Serial.println((((t1 | s2) != (l2 * 100UL)) * ((1000 - t1) - (100.0f * f1))));
  { unsigned long x = ((2.5 + 2.5) / (f1 + 100.0f)); Serial.println(x); }
  Serial.println((b1 + f2));
  { int x = ((t1 > s1) * (100UL + 2.5)); Serial.println(x); }
  { unsigned long x = ((255 - f2) - (100.0f + f1)); Serial.println(x); }
  { char x = ((b1 + i3) * (char)s2); Serial.println(x); }
  { bool x = ((bool)0.1 & (-s2)); Serial.println(x); }
  { float x = ((s1 - 40000) <= (-70000L)); Serial.println(x); }
  Serial.println((ul1 / f2));
  { bool x = (-(2.5 != u2 ? 7 : i3)); Serial.println(x); }
  { unsigned long x = ((5U / 0.1) + (0.1 - 100.0f)); Serial.println(x); }
  Serial.println(((0.1 > ul2 ? b2 : 0x7F) / l2));
  Serial.println(((f1 / 0.1) - (100.0f - 2.5)));
  { bool x = ((byte)5U != (f2 - 100.0f)); Serial.println(x); }
  Serial.println((f2 / f2));
  Serial.println(((!(b2 - t1)) / b1));
  { unsigned long x = 4000000000; x -= ul2; x++; Serial.println(x); }
  Serial.println((((i3 >= 0xFF00 ? s2 : u1) + (b1 < ul1 ? ul2 : 0xFF00)) + ((2.5 + 0.1) - (2.5 + f2))));
  { unsigned int x = ((!c2) <= (u1 * 1000)); Serial.println(x); }
  Serial.println((((s2 << 7) / u2) / s1));
  Serial.println(((7 + 'A') < (b1 <= c2)));
  Serial.println((i2 != f2));
  Serial.println(((b1 / 0.1) + (i1 * f1)));
  { long x = -123456; x -= 7L; x++; Serial.println(x); }
  Serial.println(((s2 + 0.1) - (2.5 / 0.1)));
  { int8_t x = (unsigned int)(7 - 10); Serial.println(x); }
  { int x = 1234; x += i1; x++; Serial.println(x); }
  Serial.println((10 - c2));
  Serial.println(((b1 * 100.0f) / (100.0f / 0.1)));
  Serial.println((f1 * 0.1));
  Serial.println(((char)(-t1) - ((~b1) - (100.0f * 100.0f))));
  { unsigned int x = ((c2 > 2.5) / b1); Serial.println(x); }
  { unsigned long x = ((ul1 == u1) >= (255 << 2)); Serial.println(x); }
  Serial.println((byte)u2);
  { unsigned long x = ((100UL * l2) ^ (2 << 3)); Serial.println(x); }
  Serial.println(((b1 <= 3) / ul2));
  { int8_t x = ((100.0f > 100.0f ? ul2 : 2) < (f1 + f1)); Serial.println(x); }
  { byte x = 200; x >>= 3; x++; Serial.println(x); }
}
void part3() {
  Serial.println(((7 | s2) ^ (!ul1)));
  { char x = 'a'; x &= 3; x++; Serial.println(x); }
  Serial.println((l1 / l1));
  { unsigned int x = ((unsigned int)i2 == (0.1 != 40000) ? (255 + 'A') : (b2 - u2)); Serial.println(x); }
  Serial.println((c2 * c1));
  Serial.println((f1 - f2));
  { char x = 'a'; x ^= ul2; x++; Serial.println(x); }
  { long x = -123456; x |= u2; x++; Serial.println(x); }
  Serial.println((((i1 <= 0x7F ? c2 : l1) - (70000L > c1)) / ((ul2 <= 100UL) + (0.1 + 0.1))));
  Serial.println((long)(70000L - 0.1));
  Serial.println((~t1));
  Serial.println(((2 >> 1) - (7 / 100.0f)));
  Serial.println((255 - 'A'));
  Serial.println((((70000L / f1) >= (!s2) ? (b1 > s1 ? c2 : c2) : (u2 - l2)) - ((2.5 != f1 ? 255 : u2) + (byte)2)));
  Serial.println((2 | u2));
  { int8_t x = -5; x ^= b2; x++; Serial.println(x); }
  Serial.println(((long)2.5 >= (u2 & b2)));
  { unsigned long x = ((b2 * 255) | (100.0f >= c1)); Serial.println(x); }
  { int x = (int)(255 % u1); Serial.println(x); }
  Serial.println((((ul1 << 3) & (b1 < 2)) != (-(long)1000)));
  Serial.println((((i3 - 100.0f) <= (c1 << 6)) & ((!i3) / t1)));
  Serial.println((((100.0f >= f1 ? ul2 : 3) * (i3 >= 3)) << 6));
  { unsigned long x = 4000000000; x %= i1; x++; Serial.println(x); }
  Serial.println((char)(0xFF00 + u1));
  { int8_t x = -5; x -= i1; x++; Serial.println(x); }
  Serial.println((-(s1 ^ 10)));
  { unsigned long x = 4000000000; x ^= b2; x++; Serial.println(x); }
  { char x = 'a'; x += b2; x++; Serial.println(x); }
  { char x = 'a'; x |= b2; x++; Serial.println(x); }
  Serial.println(((100.0f + f2) * (l2 * 100.0f)));
  Serial.println((b2 != ul2));
  Serial.println(((ul2 + f1) / (u2 - 0.1)));
  Serial.println((((3 - 2.5) * (0.1 + 100.0f)) == ((u1 != 2 ? i1 : 70000L) != (-0x7F) ? (3 != u2) : (l1 + b1))));
  { byte x = 200; x |= u2; x++; Serial.println(x); }
  Serial.println((0.1 - f2));
  Serial.println(((t1 < f1 ? s2 : c2) - (unsigned long)l1));
  { char x = 'a'; x &= 3; x++; Serial.println(x); }
  { char x = 'a'; x *= i1; x++; Serial.println(x); }
  Serial.println((((70000L << 6) & (1000 - 1000)) - ((s2 >= ul1 ? l1 : 1000) | (u2 >= 0.1))));
  Serial.println((!(byte)(!i3)));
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
