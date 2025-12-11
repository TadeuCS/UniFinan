import React, { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { Icon } from '../ui/Icon'
import { User } from '../../types'

export const Login: React.FC = () => {
  const { login, isAuthLoading } = useApp()

  // Stages: 'LANDING' | 'CHOOSER' | 'CREATE_EMAIL' | 'CREATE_NAME'
  const [viewStage, setViewStage] = useState<
    'LANDING' | 'CHOOSER' | 'CREATE_EMAIL' | 'CREATE_NAME'
  >('LANDING')

  // Local state for simulating "Use another account"
  const [savedAccounts, setSavedAccounts] = useState<User[]>([])
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')

  // Load saved profiles from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('finance_saved_profiles')
    if (stored) {
      setSavedAccounts(JSON.parse(stored))
    }
  }, [])

  const handleLoginClick = () => {
    // If we have saved accounts, show chooser, otherwise go straight to create
    if (savedAccounts.length > 0) {
      setViewStage('CHOOSER')
    } else {
      setViewStage('CREATE_EMAIL')
    }
  }

  const handleAccountSelect = (user: User) => {
    login(user)
  }

  const handleCreateNext = (e: React.FormEvent) => {
    e.preventDefault()
    if (viewStage === 'CREATE_EMAIL' && newEmail) {
      // Check if email already exists
      const existing = savedAccounts.find((u) => u.email.toLowerCase() === newEmail.toLowerCase())
      if (existing) {
        login(existing) // Auto login if exists
      } else {
        setViewStage('CREATE_NAME')
      }
    } else if (viewStage === 'CREATE_NAME' && newName) {
      // Create new user simulation
      const newUser: User = {
        id: `local_${Date.now()}`,
        name: newName,
        email: newEmail,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newName)}&background=random&color=fff&rounded=true&bold=true`,
        points: 0,
      }

      // Save to local storage
      const updatedAccounts = [...savedAccounts, newUser]
      setSavedAccounts(updatedAccounts)
      localStorage.setItem('finance_saved_profiles', JSON.stringify(updatedAccounts))

      // Login
      login(newUser)
    }
  }

  return (
    <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 relative z-10 w-full animate-scale-in min-h-[400px] flex flex-col">
      {/* --- STAGE 1: LANDING --- */}
      {viewStage === 'LANDING' && (
        <div className="flex flex-col items-center flex-1 justify-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 shadow-sm">
            <Icon name="savings" size={36} filled />
          </div>

          <h1 className="text-2xl font-bold text-slate-800 mb-2">UniFinan</h1>
          <p className="text-slate-500 text-center mb-8 text-sm leading-relaxed">
            Organize suas finanças, conquiste sonhos a dois e ganhe recompensas reais.
          </p>

          <button
            onClick={handleLoginClick}
            disabled={isAuthLoading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium py-3 px-4 rounded-xl transition-all shadow-sm active:scale-95 group disabled:opacity-70 disabled:pointer-events-none"
          >
            {isAuthLoading ? (
              <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"></div>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span className="group-hover:text-slate-900">Entrar com Google</span>
              </>
            )}
          </button>

          <div className="mt-8 text-center space-y-2">
            <p className="text-[10px] text-slate-400">
              Ao entrar, você concorda com nossos Termos de Uso. <br />
              <span className="text-emerald-600 font-bold opacity-70">
                (Modo Simulação Ativado)
              </span>
            </p>
          </div>
        </div>
      )}

      {/* --- STAGE 2: ACCOUNT CHOOSER --- */}
      {viewStage === 'CHOOSER' && (
        <div className="flex flex-col flex-1 animate-fade-in">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <svg
                className="w-10 h-10"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            </div>
            <h2 className="text-xl font-medium text-slate-800">Escolha uma conta</h2>
            <p className="text-sm text-slate-500">para ir para UniFinan</p>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[250px] -mx-8 px-8">
            {savedAccounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => handleAccountSelect(acc)}
                className="w-full py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 text-left group"
              >
                <img src={acc.avatar} alt={acc.name} className="w-8 h-8 rounded-full" />
                <div className="flex-1">
                  <p className="font-medium text-slate-700 text-sm group-hover:text-slate-900">
                    {acc.name}
                  </p>
                  <p className="text-xs text-slate-500">{acc.email}</p>
                </div>
              </button>
            ))}

            <button
              onClick={() => setViewStage('CREATE_EMAIL')}
              className="w-full py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 text-slate-600">
                <Icon name="person_add" size={18} />
              </div>
              <p className="font-medium text-slate-700 text-sm">Usar outra conta</p>
            </button>
          </div>
        </div>
      )}

      {/* --- STAGE 3: CREATE (EMAIL) --- */}
      {viewStage === 'CREATE_EMAIL' && (
        <form onSubmit={handleCreateNext} className="flex flex-col flex-1 animate-fade-in">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <svg
                className="w-10 h-10"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            </div>
            <h2 className="text-xl font-medium text-slate-800">Fazer login</h2>
            <p className="text-sm text-slate-500">Prosseguir para UniFinan</p>
          </div>

          <div className="flex-1">
            <div className="relative">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="peer w-full border border-slate-300 rounded-lg px-3 pt-5 pb-2 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-transparent"
                placeholder="Email"
                autoFocus
                required
              />
              <label className="absolute left-3 top-2 text-xs text-slate-500 transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-slate-400 peer-focus:top-2 peer-focus:text-xs peer-focus:text-blue-600 bg-white px-1">
                Email ou telefone
              </label>
            </div>
            <button type="button" className="text-sm font-bold text-blue-600 mt-2">
              Esqueceu seu e-mail?
            </button>

            <div className="mt-8 text-sm text-slate-500">
              Não está no seu computador? Use o modo Convidado para fazer login com privacidade.{' '}
              <span className="font-bold text-blue-600 cursor-pointer">Saiba mais</span>
            </div>
          </div>

          <div className="flex justify-between items-center mt-6">
            <button
              type="button"
              onClick={() => setViewStage(savedAccounts.length > 0 ? 'CHOOSER' : 'LANDING')}
              className="text-blue-600 font-bold text-sm hover:bg-blue-50 px-4 py-2 rounded-lg"
            >
              Voltar
            </button>
            <button
              type="submit"
              className="bg-blue-600 text-white font-bold text-sm px-6 py-2 rounded-full hover:bg-blue-700 shadow-sm"
            >
              Avançar
            </button>
          </div>
        </form>
      )}

      {/* --- STAGE 4: CREATE (NAME) --- */}
      {viewStage === 'CREATE_NAME' && (
        <form onSubmit={handleCreateNext} className="flex flex-col flex-1 animate-fade-in">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <svg
                className="w-10 h-10"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            </div>
            <h2 className="text-xl font-medium text-slate-800">Bem-vindo(a)</h2>
            <button
              type="button"
              onClick={() => setViewStage('CREATE_EMAIL')}
              className="flex items-center justify-center gap-1 mx-auto border border-slate-200 rounded-full px-3 py-1 mt-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              <Icon name="account_circle" size={16} />
              {newEmail}
              <Icon name="keyboard_arrow_down" size={16} />
            </button>
          </div>

          <div className="flex-1">
            <p className="text-sm text-slate-600 mb-4">Como devemos chamar você no app?</p>
            <div className="relative">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="peer w-full border border-slate-300 rounded-lg px-3 pt-5 pb-2 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-transparent"
                placeholder="Nome completo"
                autoFocus
                required
              />
              <label className="absolute left-3 top-2 text-xs text-slate-500 transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-slate-400 peer-focus:top-2 peer-focus:text-xs peer-focus:text-blue-600 bg-white px-1">
                Seu nome
              </label>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              type="submit"
              className="bg-blue-600 text-white font-bold text-sm px-6 py-2 rounded-full hover:bg-blue-700 shadow-sm"
            >
              Entrar
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
