import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { ProfessorComUsuario, Titulacao } from '../models/Professor';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';

// O formulário junta os dados de login (usuario) e os dados de professor.
const vazio = {
  nome: '', email: '', senha: '',
  siape: '', titulacao: '' as Titulacao | '', areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

export default function Professores() {
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([]);
  const [form, setForm] = useState(vazio);
  const [editando, setEditando] = useState<ProfessorComUsuario | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setProfessores(await professorService.listar<ProfessorComUsuario>('?_expand=usuario'));
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os professores.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function limpar() {
    setForm(vazio);
    setEditando(null);
    setErros({});
  }

  function editar(p: ProfessorComUsuario) {
    setEditando(p);
    setErros({});
    setForm({
      nome: p.usuario.nome, email: p.usuario.email, senha: p.usuario.senha, siape: p.siape,
      titulacao: p.titulacao, areaAtuacao: p.areaAtuacao, externo: p.externo, instituicaoOrigem: p.instituicaoOrigem,
    });
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!form.nome.trim()) novos.nome = 'Informe o nome.';
    if (!form.email.includes('@')) novos.email = 'Informe um e-mail válido.';
    if (!form.senha) novos.senha = 'Informe a senha.';
    if (!form.siape.trim()) novos.siape = 'Informe o SIAPE.';
    if (!form.titulacao) novos.titulacao = 'Escolha a titulação.';
    if (form.externo && !form.instituicaoOrigem.trim()) novos.instituicaoOrigem = 'Informe a instituição de origem.';
    setErros(novos);
    if (Object.keys(novos).length || !form.titulacao) return;

    const { nome, email, senha, titulacao, ...professor } = form;
    try {
      const mesmoEmail = await usuarioService.listar(`?email=${encodeURIComponent(email)}`);
      if (mesmoEmail.some((u) => u.id !== editando?.usuarioId)) {
        setErros({ email: 'Já existe um usuário com este e-mail.' });
        return;
      }
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome, email, senha });
        await professorService.atualizar(editando.id, { ...professor, titulacao });
      } else {
        const usuario = await usuarioService.criar({
          nome, email, senha, perfil: 'PROFESSOR', ativo: true, criadoEm: new Date().toISOString(),
        });
        await professorService.criar({ ...professor, titulacao, usuarioId: usuario.id });
      }
      setMensagem({ variant: 'success', texto: 'Professor salvo com sucesso.' });
      limpar();
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao salvar o professor.' });
    }
  }

  async function excluir(p: ProfessorComUsuario) {
    if (!confirm(`Excluir o professor ${p.usuario.nome}?`)) return;
    try {
      const orienta = await tccService.listar(`?orientadorId=${p.id}`);
      const coorienta = await tccService.listar(`?coorientadorId=${p.id}`);
      const bancas = await membroBancaService.listar(`?professorId=${p.id}`);
      if (orienta.length || coorienta.length || bancas.length) {
        setMensagem({ variant: 'danger', texto: `${p.usuario.nome} orienta TCCs ou participa de bancas e não pode ser excluído.` });
        return;
      }
      await professorService.excluir(p.id);
      await usuarioService.excluir(p.usuarioId);
      setMensagem({ variant: 'success', texto: 'Professor excluído.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao excluir o professor.' });
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Professores</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar professor' : 'Novo professor'}>
            <form onSubmit={salvar} noValidate>
              <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Senha" name="senha" type="password" value={form.senha} error={erros.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })} />
              <Input label="SIAPE" name="siape" value={form.siape} error={erros.siape}
                onChange={(e) => setForm({ ...form, siape: e.target.value })} />
              <Select label="Titulação" name="titulacao" value={form.titulacao} error={erros.titulacao}
                options={[
                  { value: 'ESPECIALISTA', label: 'Especialista' },
                  { value: 'MESTRE', label: 'Mestre' },
                  { value: 'DOUTOR', label: 'Doutor' },
                ]}
                onChange={(e) => setForm({ ...form, titulacao: e.target.value as Titulacao | '' })} />
              <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao}
                onChange={(e) => setForm({ ...form, areaAtuacao: e.target.value })} />
              <Select label="Membro externo?" name="externo" value={String(form.externo)}
                options={[{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]}
                onChange={(e) => setForm({ ...form, externo: e.target.value === 'true' })} />
              {form.externo && (
                <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem}
                  error={erros.instituicaoOrigem} onChange={(e) => setForm({ ...form, instituicaoOrigem: e.target.value })} />
              )}
              <div className="d-flex gap-2">
                <Button type="submit">Salvar</Button>
                {editando && <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Professores cadastrados">
            {carregando ? <Spinner /> : (
              <Table
                data={professores}
                columns={[
                  { titulo: 'Nome', valor: (p) => p.usuario.nome },
                  { titulo: 'E-mail', valor: (p) => p.usuario.email },
                  { titulo: 'Titulação', valor: (p) => p.titulacao },
                  { titulo: 'Externo', valor: (p) => (p.externo ? `Sim (${p.instituicaoOrigem})` : 'Não') },
                ]}
                renderActions={(p) => (
                  <>
                    <Button size="sm" variant="outline-primary" onClick={() => editar(p)}>Editar</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => excluir(p)}>Excluir</Button>
                  </>
                )}
              />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
