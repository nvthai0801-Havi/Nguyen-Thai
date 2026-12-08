import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi không mong muốn trong ứng dụng.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[SuaSpeak ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('Missing or insufficient permissions') || friendly.includes('operationType')) {
        friendly = 'Không đủ quyền truy cập dữ liệu đám mây. Vui lòng đăng nhập lại bằng Google hoặc tải lại trang.';
      }
      return (
        <div className="min-h-screen bg-[#0B1120] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#1E293B] border border-slate-700 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-semibold text-rose-400">Đã có sự cố xảy ra</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-medium text-sm rounded-lg transition-colors"
            >
              Tải lại ứng dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
