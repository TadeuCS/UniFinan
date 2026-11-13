import React from 'react';
import { EmptyState, Button, Icon } from '@shared/ui';

interface State { error: Error | null }

/** Rede de protecao: erro de render ou falha de chunk vira tela de erro (nunca tela em branco). */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="py-8">
        <EmptyState
          size="lg"
          icon="error"
          title="Algo deu errado ao carregar esta tela"
          description="Verifique sua conexão e tente novamente. Se o problema continuar, o app pode ter sido atualizado."
          action={<Button onClick={() => window.location.reload()} icon={<Icon name="refresh" size={20} />}>Recarregar</Button>}
        />
      </div>
    );
  }
}
