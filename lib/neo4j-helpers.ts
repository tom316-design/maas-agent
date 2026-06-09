import { Session, Transaction } from 'neo4j-driver';
import { neo4jDriver } from '../neo4j';

type TransactionWork<T> = (tx: Transaction) => Promise<T>;

export async function withNeo4jSession<T>(
  mode: 'read' | 'write',
  work: TransactionWork<T>
): Promise<T> {
  const session: Session = neo4jDriver.session();
  try {
    if (mode === 'read') {
      return await session.readTransaction(work);
    }
    return await session.writeTransaction(work);
  } finally {
    await session.close();
  }
}
