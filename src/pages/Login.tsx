import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Input from '../components/Input';
import { menus } from '../components/Sidebar';
import { authService } from '../services/authService';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros: Record<string, string> = {};
    if (!email) novosErros.email = 'Informe o e-mail.';
    if (!senha) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    if (Object.keys(novosErros).length) return;

    setCarregando(true);
    setErro('');
    try {
      const usuario = await authService.login(email, senha);
      if (usuario) navigate(menus[usuario.perfil][0].rota);
      else setErro('E-mail ou senha inválidos.');
    } catch {
      setErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <div className="col-md-6 bg-primary text-white d-flex flex-column justify-content-center p-5">
          <h1>BancaTCC</h1>
          <p className="lead">Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.</p>
        </div>
        <div className="col-md-6 d-flex align-items-center justify-content-center bg-light p-4">
          <form className="card shadow-sm p-4 w-100" style={{ maxWidth: 400 }} onSubmit={entrar} noValidate>
            <h2 className="h4 mb-3">Entrar</h2>
            {erro && <Alert variant="danger">{erro}</Alert>}
            <Input label="E-mail" name="email" type="email" value={email} error={erros.email}
              onChange={(e) => setEmail(e.target.value)} placeholder="seu@univ.edu.br" />
            <Input label="Senha" name="senha" type="password" value={senha} error={erros.senha}
              onChange={(e) => setSenha(e.target.value)} />
            <Button type="submit" disabled={carregando}>{carregando ? 'Entrando...' : 'Entrar'}</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
