export const validateName = (v) => {
  const s = v.trim();
  if (s.length < 2) return 'Name must be at least 2 characters';
  if (s.length > 60) return 'Name must be at most 60 characters';
  return '';
};

export const validateEmail = (v) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter a valid email address';

export const validatePassword = (v) => {
  if (v.length < 8) return 'Password must be at least 8 characters';
  if (v.length > 72) return 'Password must be at most 72 characters';
  if (!/[A-Za-z]/.test(v)) return 'Password must contain a letter';
  if (!/\d/.test(v)) return 'Password must contain a number';
  return '';
};

export const compact = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));
