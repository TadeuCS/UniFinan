

import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Translations Resources
const resources = {
  'pt-BR': {
    translation: {
      common: {
        add: 'Adicionar',
        cancel: 'Cancelar',
        save: 'Salvar',
        edit: 'Editar',
        delete: 'Excluir',
        back: 'Voltar',
        confirm: 'Confirmar',
        filter: 'Filtrar',
        clear: 'Limpar',
        apply: 'Aplicar',
        search: 'Buscar...',
        loading: 'Carregando...',
        available: 'Disponível',
        balance: 'Saldo',
      },
      sidebar: {
        main: 'Principal',
        dashboard: 'Visão Geral',
        extract: 'Extrato Completo',
        management: 'Gerenciamento',
        members: 'Membros da Família',
        accounts: 'Contas Bancárias',
        cards: 'Cartões de Crédito',
        categories: 'Categorias',
        goals: 'Sonhos & Objetivos',
        budgets: 'Orçamentos',
        analysis: 'Análise',
        reports: 'Relatórios',
        gamification: 'Financial Bonding',
        system: 'Sistema',
        settings: 'Configurações',
        invite: 'Indicar para Amigo',
        logout: 'Sair da Conta'
      },
      settings: {
        title: 'Configurações',
        theme: 'Tema Escuro',
        hideBalance: 'Ocultar Saldos',
        language: 'Idioma do App',
        notifications: 'Notificações Inteligentes',
        security: 'Segurança',
        biometrics: 'Biometria',
        integrations: 'Integrações',
        openFinance: 'Open Finance',
        importPdf: 'Importar Fatura PDF',
        customizeHome: 'Personalizar Home'
      },
      transactions: {
        title: 'Extrato Completo',
        income: 'Receita',
        expense: 'Despesa',
        transfer: 'Transferência',
        pending: 'Pendente',
        completed: 'Conciliado',
        filters: 'Filtros',
        date: 'Data',
        status: 'Status',
        category: 'Categoria',
        account: 'Conta',
        valueRange: 'Faixa de Valor',
        description: 'Descrição',
        noTransactions: 'Nenhuma transação encontrada.'
      }
    }
  },
  'en-US': {
    translation: {
      common: {
        add: 'Add',
        cancel: 'Cancel',
        save: 'Save',
        edit: 'Edit',
        delete: 'Delete',
        back: 'Back',
        confirm: 'Confirm',
        filter: 'Filter',
        clear: 'Clear',
        apply: 'Apply',
        search: 'Search...',
        loading: 'Loading...',
        available: 'Available',
        balance: 'Balance',
      },
      sidebar: {
        main: 'Main',
        dashboard: 'Overview',
        extract: 'Transactions',
        management: 'Management',
        members: 'Family Members',
        accounts: 'Bank Accounts',
        cards: 'Credit Cards',
        categories: 'Categories',
        goals: 'Dreams & Goals',
        budgets: 'Budgets',
        analysis: 'Analysis',
        reports: 'Reports',
        gamification: 'Financial Bonding',
        system: 'System',
        settings: 'Settings',
        invite: 'Invite a Friend',
        logout: 'Sign Out'
      },
      settings: {
        title: 'Settings',
        theme: 'Dark Mode',
        hideBalance: 'Hide Balances',
        language: 'App Language',
        notifications: 'Smart Notifications',
        security: 'Security',
        biometrics: 'Biometrics',
        integrations: 'Integrations',
        openFinance: 'Open Finance',
        importPdf: 'Import Invoice PDF',
        customizeHome: 'Customize Home'
      },
      transactions: {
        title: 'All Transactions',
        income: 'Income',
        expense: 'Expense',
        transfer: 'Transfer',
        pending: 'Pending',
        completed: 'Cleared',
        filters: 'Filters',
        date: 'Date',
        status: 'Status',
        category: 'Category',
        account: 'Account',
        valueRange: 'Value Range',
        description: 'Description',
        noTransactions: 'No transactions found.'
      }
    }
  },
  'es-ES': {
    translation: {
      common: {
        add: 'Añadir',
        cancel: 'Cancelar',
        save: 'Guardar',
        edit: 'Editar',
        delete: 'Eliminar',
        back: 'Volver',
        confirm: 'Confirmar',
        filter: 'Filtrar',
        clear: 'Limpiar',
        apply: 'Aplicar',
        search: 'Buscar...',
        loading: 'Cargando...',
        available: 'Disponible',
        balance: 'Saldo',
      },
      sidebar: {
        main: 'Principal',
        dashboard: 'Visión General',
        extract: 'Transacciones',
        management: 'Gestión',
        members: 'Miembros de Familia',
        accounts: 'Cuentas Bancarias',
        cards: 'Tarjetas de Crédito',
        categories: 'Categorías',
        goals: 'Sueños y Metas',
        budgets: 'Presupuestos',
        analysis: 'Análisis',
        reports: 'Informes',
        gamification: 'Financial Bonding',
        system: 'Sistema',
        settings: 'Configuración',
        invite: 'Invitar a un Amigo',
        logout: 'Cerrar Sesión'
      },
      settings: {
        title: 'Configuración',
        theme: 'Modo Oscuro',
        hideBalance: 'Ocultar Saldos',
        language: 'Idioma de la App',
        notifications: 'Notificaciones Inteligentes',
        security: 'Seguridad',
        biometrics: 'Biometría',
        integrations: 'Integraciones',
        openFinance: 'Open Finance',
        importPdf: 'Importar Factura PDF',
        customizeHome: 'Personalizar Inicio'
      },
      transactions: {
        title: 'Extracto Completo',
        income: 'Ingresos',
        expense: 'Gastos',
        transfer: 'Transferencia',
        pending: 'Pendiente',
        completed: 'Conciliado',
        filters: 'Filtros',
        date: 'Fecha',
        status: 'Estado',
        category: 'Categoría',
        account: 'Cuenta',
        valueRange: 'Rango de Valor',
        description: 'Descripción',
        noTransactions: 'No se encontraron transacciones.'
      }
    }
  }
};

// Initialize i18next
i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'pt-BR',
    debug: false,
    interpolation: {
      escapeValue: false, // React already safes from xss
    },
    detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage'],
        lookupLocalStorage: 'i18nextLng'
    }
  });

export default i18next;
