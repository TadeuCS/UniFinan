import React from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, Button, Icon } from '@shared/ui';

export const NotFound: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="pb-20 animate-fade-in">
      <EmptyState
        size="lg"
        icon="search_off"
        title="Página não encontrada"
        description="O endereço que você abriu não existe ou foi movido. Volte ao início para continuar."
        action={<Button onClick={() => navigate('/', { replace: true })} icon={<Icon name="home" size={20} />}>Voltar ao início</Button>}
      />
    </div>
  );
};
