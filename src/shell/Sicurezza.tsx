// Il rimando fisso: Giardino non sostituisce medico, farmacista o SSN. In emergenza, 112.
export function Avvertenza({ compatta = false }: { compatta?: boolean }) {
  return (
    <p className={`text-center ${compatta ? 'text-[12px]' : 'text-[14px]'} text-[var(--testo-tenue)] px-4`}>
      <span className="text-rosso112 font-bold">●</span> Non sostituisce medico, farmacista o SSN — in emergenza chiama il{' '}
      <a href="tel:112" className="font-bold text-carta-50 underline">112</a>
    </p>
  );
}
