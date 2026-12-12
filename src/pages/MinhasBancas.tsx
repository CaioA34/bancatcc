import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { MembroComBanca } from '../models/MembroBanca';
import type { Tcc } from '../models/Tcc';
import { authService } from '../services/authService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';

export default function MinhasBancas() {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [membros, setMembros] = useState<MembroComBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const [professor] = await professorService.listar(`?usuarioId=${usuario.id}`);
      setMembros(await membroBancaService.listar<MembroComBanca>(`?professorId=${professor.id}&_expand=banca`));
      setTccs(await tccService.listar());
    } catch {
      setErro('Erro ao carregar as bancas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  return (
    <>
      <h1 className="h3 mb-4">Minhas bancas</h1>
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        {carregando ? <Spinner /> : (
          <Table
            data={membros}
            columns={[
              { titulo: 'Data / hora', valor: (m) => new Date(m.banca.dataHoraInicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) },
              { titulo: 'TCC', valor: (m) => tccs.find((t) => t.id === m.banca.tccId)?.titulo },
              { titulo: 'Papel', valor: (m) => <Badge>{m.papel}</Badge> },
              { titulo: 'Status da banca', valor: (m) => <Badge>{m.banca.status}</Badge> },
            ]}
            renderActions={(m) => (
              <Button size="sm" variant="outline-primary" onClick={() => navigate(`/professor/bancas/${m.id}`)}>
                {m.banca.status === 'CONFIRMADA' && m.papel !== 'SUPLENTE' ? 'Avaliar' : 'Ver'}
              </Button>
            )}
          />
        )}
      </Card>
    </>
  );
}
