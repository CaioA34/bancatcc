import { useEffect, useState } from 'react';
import Input from './Input';

interface InputDataProps {
  label: string;
  name: string;
  value: string;
  onChange: (iso: string) => void;
  comHora?: boolean;
  error?: string;
}

// "23112026" -> "23/11/2026" (e "231120261400" -> "23/11/2026 14:00")
function mascarar(digitos: string) {
  let texto = '';
  for (let i = 0; i < digitos.length; i++) {
    if (i === 2 || i === 4) texto += '/';
    if (i === 8) texto += ' ';
    if (i === 10) texto += ':';
    texto += digitos[i];
  }
  return texto;
}

// "2026-11-23T14:00" -> "23/11/2026 14:00"
function paraTexto(iso: string) {
  if (!iso) return '';
  const [data, hora] = iso.split('T');
  return data.split('-').reverse().join('/') + (hora ? ` ${hora.slice(0, 5)}` : '');
}

// Campo de data em dd/mm/aaaa, porque o input "date" segue o idioma do navegador.
// O valor fica no formato do banco (aaaa-mm-dd ou aaaa-mm-ddThh:mm), e vazio enquanto a data estiver incompleta ou inválida.
export default function InputData({ label, name, value, onChange, comHora = false, error }: InputDataProps) {
  const tamanho = comHora ? 12 : 8;
  const [texto, setTexto] = useState(paraTexto(value));

  function paraIso(digitos: string) {
    if (digitos.length < tamanho) return '';
    const dia = digitos.slice(0, 2);
    const mes = digitos.slice(2, 4);
    const ano = digitos.slice(4, 8);
    const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
    if (data.getMonth() !== Number(mes) - 1 || data.getDate() !== Number(dia)) return '';
    if (!comHora) return `${ano}-${mes}-${dia}`;
    const hora = digitos.slice(8, 10);
    const minuto = digitos.slice(10, 12);
    if (Number(hora) > 23 || Number(minuto) > 59) return '';
    return `${ano}-${mes}-${dia}T${hora}:${minuto}`;
  }

  const digitosDoTexto = [...texto].filter((c) => c >= '0' && c <= '9').join('');

  // Atualiza o texto quando a página troca o valor (ao editar ou limpar o formulário).
  useEffect(() => {
    if (value !== paraIso(digitosDoTexto)) setTexto(paraTexto(value));
  }, [value]);

  return (
    <Input label={label} name={name} value={texto} error={error} inputMode="numeric"
      placeholder={comHora ? 'dd/mm/aaaa hh:mm' : 'dd/mm/aaaa'}
      onChange={(e) => {
        const digitos = [...e.target.value].filter((c) => c >= '0' && c <= '9').join('').slice(0, tamanho);
        setTexto(mascarar(digitos));
        onChange(paraIso(digitos));
      }} />
  );
}
