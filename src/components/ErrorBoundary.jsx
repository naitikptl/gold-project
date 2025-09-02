import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-md-8">
              <div className="card border-danger">
                <div className="card-header bg-danger text-white">
                  <h5 className="mb-0">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    Something went wrong
                  </h5>
                </div>
                <div className="card-body">
                  <div className="text-center mb-4">
                    <i className="fas fa-bug text-danger mb-3" style={{fontSize: '3rem'}}></i>
                    <h6>An unexpected error occurred</h6>
                    <p className="text-muted">
                      The application encountered an error and couldn't continue. 
                      Please try refreshing the page or contact support if the problem persists.
                    </p>
                  </div>
                  
                  <div className="d-flex justify-content-center gap-2 mb-4">
                    <button 
                      className="btn btn-primary"
                      onClick={() => window.location.reload()}
                    >
                      <i className="fas fa-refresh me-1"></i>
                      Refresh Page
                    </button>
                    <button 
                      className="btn btn-outline-secondary"
                      onClick={() => window.history.back()}
                    >
                      <i className="fas fa-arrow-left me-1"></i>
                      Go Back
                    </button>
                  </div>

                  {process.env.NODE_ENV === 'development' && this.state.error && (
                    <div className="card bg-light">
                      <div className="card-header">
                        <h6 className="mb-0 text-danger">Error Details (Development Only)</h6>
                      </div>
                      <div className="card-body">
                        <pre className="text-danger small">
                          {this.state.error.toString()}
                        </pre>
                        {this.state.errorInfo && (
                          <details className="mt-2">
                            <summary className="text-muted">Stack Trace</summary>
                            <pre className="text-muted small mt-2">
                              {this.state.errorInfo.componentStack}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
