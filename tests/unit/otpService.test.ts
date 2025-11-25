import { generateOtp, verifyHashedOtp } from '../../src/services/otpService';

describe('OTP service', () => {
  test('generate length', () => {
    const otp = generateOtp(6);
    expect(otp).toHaveLength(6);
    expect(/^[0-9]{6}$/.test(otp)).toBe(true);
  });

  test('hash and verify', () => {
    const otp = '123456';
    const h = verifyHashedOtp.hash(otp);
    expect(verifyHashedOtp.verify(otp, h)).toBe(true);
    expect(verifyHashedOtp.verify('000000', h)).toBe(false);
  });
});
