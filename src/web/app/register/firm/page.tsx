import { isConfirmed, type StepParams } from '../confirmed';
import { RegisterFlow } from '../flow';

export default async function RegisterFirm({ searchParams }: { searchParams: StepParams }) {
  return <RegisterFlow category="firm" confirmed={await isConfirmed(searchParams)} />;
}
