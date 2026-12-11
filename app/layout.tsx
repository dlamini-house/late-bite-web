import "@fontsource/barlow-condensed/latin-900.css";
import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Late Bite | Auckland Park",
  description:
    "Overnight delivery to student residences. Beta · Test orders only.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body>{children}</body>
    </html>
  );
}
