export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-gradient-to-br from-[#fef9f3] via-[#e8f5e9] to-[#f1f8e9]">
      {children}
    </div>
  );
}
