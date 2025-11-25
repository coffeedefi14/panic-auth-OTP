export const sendOtp = async (email: string, otp: string) => {
  console.log('[mailgun mock] send', email, otp);
  return true;
};
