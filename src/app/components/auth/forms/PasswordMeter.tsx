import type { passwordStrength } from "@/lib/auth/password-strength";

export default function PasswordMeter({ strength }: { strength: ReturnType<typeof passwordStrength> }) {
  const { level, hint } = strength;
  const color = level === "Strong" ? "#9ce5bf" : level === "Mild" ? "#efc887" : "#ffb4b4";
  const segments = ["Weak", "Mild", "Strong"].indexOf(level) + 1;

  return (
    <div id="password-strength" aria-live="polite" className="text-sm leading-5 text-soft-ivory/85">
      <div className="flex items-center gap-2">
        <span className="flex flex-1 gap-1" aria-hidden="true">
          {[1, 2, 3].map(step => (
            <span key={step} className="h-1 flex-1 rounded-full bg-white/20 transition-colors"
              style={{ backgroundColor: step <= segments ? color : undefined }} />
          ))}
        </span>
        {level && <strong style={{ color }}>Password strength: {level}</strong>}
      </div>
      {hint && <p className="mt-1">{hint}</p>}
    </div>
  );
}
