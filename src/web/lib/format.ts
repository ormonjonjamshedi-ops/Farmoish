/** +992900112233 → +992 90 011 22 33 */
export const showPhone = (phone: string) => phone.replace(/^(\+992)(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
