import { mapTiles } from '../../../lib/tiles';
import { isConfirmed, type StepParams } from '../confirmed';
import { RegisterFlow } from '../flow';

export default async function RegisterShop({ searchParams }: { searchParams: StepParams }) {
  return <RegisterFlow category="shop" confirmed={await isConfirmed(searchParams)} tiles={mapTiles()} />;
}
