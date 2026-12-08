import { TrendExplorer } from '../components/TrendExplorer';

export function TrendLabView() {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <h1>Trend lab</h1>
      <p className="alt-banner"><span><b>Alternative view.</b> A free-play sandbox for every trend in the lecture. Pick a property, select elements to compare, and switch the radius definition to see why textbooks disagree on exact numbers.</span></p>
      <TrendExplorer initial="rCalc" choices={['rCalc', 'rEmp', 'rCov', 'ie1', 'ea', 'en']} showChart />
    </div>
  );
}
