type Identity = { name?: string; email?: string; currentPassword?: string };

export function passwordStrength(password: string, identity: Identity = {}) {
  const text = password.trim();
  const length = Array.from(text).length;
  const symbol = /[\p{P}\p{S}]/u.test(text);
  const varied = new Set(text.toLowerCase()).size >= 4;
  const personal = [identity.name, identity.email, identity.email?.split("@")[0]]
    .some(value => value && value.trim().toLowerCase() === text.toLowerCase());

  let hint = "";
  if (password.length > 72) hint = "Use at most 72 characters.";
  else if (length < 8) hint = "Use at least 8 characters and a symbol such as ! or #.";
  else if (personal) hint = "Choose something different from your name or email.";
  else if (password === identity.currentPassword) hint = "Choose a different password from your current one.";
  else if (!varied) hint = "Use at least four different characters.";
  else if (!symbol) hint = "Add a symbol such as ! or #.";
  else if (!/[\p{L}\p{N}]/u.test(text)) hint = "Include a letter or number alongside the symbol.";

  const level = !password ? "" : !hint ? "Strong" : length >= 8 && !personal && varied ? "Mild" : "Weak";
  return { level, hint, valid: !hint };
}
