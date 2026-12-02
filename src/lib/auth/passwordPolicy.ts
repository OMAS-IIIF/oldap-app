/** Password composition required when setting a new password in the OLDAP app. */
export const newPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
