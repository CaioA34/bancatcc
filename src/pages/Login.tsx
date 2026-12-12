import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Input from '../components/Input';
import { menus } from '../components/Sidebar';
import { authService } from '../services/authService';
import { usuarioService } from '../services/usuarioService';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [primeiroAcesso, setPrimeiroAcesso] = useState(false);
  const [nome, setNome] = useState('');

  // Com o banco vazio ninguém consegue entrar, então a tela cria o primeiro coordenador.
  async function verificarBanco() {
    try {
      setPrimeiroAcesso((await usuarioService.listar()).length === 0);
    } catch {
      setErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.');
    }
  }

  useEffect(() => {
    verificarBanco();
  }, []);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros: Record<string, string> = {};
    if (primeiroAcesso && !nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!email) novosErros.email = 'Informe o e-mail.';
    if (!senha) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    if (Object.keys(novosErros).length) return;

    setCarregando(true);
    setErro('');
    try {
      if (primeiroAcesso) {
        await usuarioService.criar({ nome, email, senha, perfil: 'COORDENADOR', ativo: true, criadoEm: new Date().toISOString() });
      }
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
        {/* Gradiente azul-escuro da tela de login do Figma. */}
        <div className="col-md-6 text-white d-flex flex-column justify-content-center p-5"
          style={{ background: 'linear-gradient(135deg, #1b2a4a, #1f4e9c)' }}>
          <h1 className="fw-bold"><i className="bi bi-mortarboard-fill me-2"></i>BancaTCC</h1>
          <p className="lead">Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.</p>
        </div>
        <div className="col-md-6 d-flex align-items-center justify-content-center p-4" style={{ background: '#f4f6fb' }}>
          <form className="card shadow-sm p-4 w-100" style={{ maxWidth: 400 }} onSubmit={entrar} noValidate>
            <h2 className="h4 mb-1">{primeiroAcesso ? 'Primeiro acesso: crie o coordenador' : 'Entrar'}</h2>
            <p className="text-muted small mb-3">
              {primeiroAcesso ? 'O banco está vazio. Crie a conta do coordenador.' : 'Use seu e-mail institucional.'}
            </p>
            {erro && <Alert variant="danger">{erro}</Alert>}
            {primeiroAcesso && (
              <Input label="Nome" name="nome" value={nome} error={erros.nome} onChange={(e) => setNome(e.target.value)} />
            )}
            <Input label="E-mail" name="email" type="email" value={email} error={erros.email}
              onChange={(e) => setEmail(e.target.value)} placeholder="seu@email" />
            <Input label="Senha" name="senha" type="password" value={senha} error={erros.senha}
              onChange={(e) => setSenha(e.target.value)} />
            <Button type="submit" disabled={carregando}>{carregando ? 'Entrando...' : primeiroAcesso ? 'Criar e entrar' : 'Entrar'}</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
