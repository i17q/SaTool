import { Component, ReactNode } from "react";

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center text-center p-6">
        <div>
          <p className="text-xl mb-4">حدث خطأ غير متوقع في هذه الصفحة.</p>
          <a href="/" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">العودة للرئيسية</a>
        </div>
      </div>
    );
  }
}
