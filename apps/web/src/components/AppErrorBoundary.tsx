import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface AppErrorBoundaryProps {
  children: ReactNode;
  initialError?: Error | null;
  onReset?: () => void;
}

interface AppErrorBoundaryState {
  error: Error | null;
  componentStack: string | null;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      error: props.initialError ?? null,
      componentStack: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({
      error,
      componentStack: info.componentStack ?? null,
    });
  }

  private handleRecover = (): void => {
    this.setState({ error: null, componentStack: null });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  override render(): ReactNode {
    const activeError = this.state.error ?? this.props.initialError ?? null;
    if (!activeError) {
      return this.props.children;
    }

    return (
      <main className="vm-error-shell">
        <section className="vm-error-card" role="alert" aria-live="assertive">
          <div className="vm-error-head">
            <span className="vm-error-seal" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5" />
                <path d="M12 16.25h.01" />
              </svg>
            </span>
            <div>
              <p className="vm-error-kicker">Khôi phục bàn đọc Vận Mệnh</p>
              <h2 className="vm-error-title">Không thể hiển thị lá số tại phiên này</h2>
            </div>
          </div>

          <p className="vm-error-body">
            Đã phát sinh trục trặc khi nạp bảng dữ liệu lịch pháp hoặc trình bày lá số. Mọi thông
            tin ngày giờ sinh của bạn chỉ xử lý cục bộ trên trình duyệt và hoàn toàn an toàn.
          </p>

          <div className="vm-error-actions">
            <button
              type="button"
              className="vm-btn vm-btn-primary"
              onClick={this.handleRecover}
            >
              Khôi phục phiên làm việc
            </button>
            <button type="button" className="vm-btn" onClick={this.handleReload}>
              Tải lại toàn trang
            </button>
          </div>

          <details className="vm-error-details">
            <summary>Chi tiết kỹ thuật dành cho kiểm chứng</summary>
            <pre className="vm-error-pre">
              {activeError.message}
              {this.state.componentStack ? `\n${this.state.componentStack.trim()}` : ''}
            </pre>
          </details>
        </section>
      </main>
    );
  }
}
