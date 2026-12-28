import styles from "./AuthFrame.module.css";
import {
  AuthBackdrop,
  AuthGlow,
  AuthHeading,
  AuthLogo,
  PhotoArc,
  Stage,
} from "@/app/components/auth";

export default function AuthFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${styles.frame} fixed inset-0 z-[2000] bg-dark-burgundy`}>
      <AuthBackdrop />
      <div className={styles.arc}><PhotoArc /></div>
      <AuthGlow />

      <div className={`${styles.brand} absolute inset-0 z-30`}>
        <Stage>
          <AuthLogo />
          <AuthHeading />
        </Stage>
      </div>

      <div className={`${styles.content} absolute inset-0 z-40`}>{children}</div>
    </div>
  );
}
