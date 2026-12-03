export type Category = 'romance' | 'comida' | 'comodin' | 'picante' | 'relax';

export interface CouponTemplate {
  title: string;
  description: string;
  category: Category;
}

export const COUPON_TEMPLATES: CouponTemplate[] = [
  { title: 'Elegir la película', description: 'Sin quejas ni discusiones sobre qué mirar hoy.', category: 'comodin' },
  { title: 'Masaje de 20 minutos', description: 'En espalda o pies, con música tranquila.', category: 'relax' },
  { title: 'Cena a elección', description: 'Pedimos delivery o cocino lo que vos quieras.', category: 'comida' },
  { title: 'Desayuno en la cama', description: 'Incluye café/mate y algo rico.', category: 'romance' },
  { title: 'Comodín: Hoy lavás vos', description: 'Me exime de lavar los platos después de comer.', category: 'comodin' },
  { title: 'Noche sin celulares', description: '100% atención mutua y charla o juegos.', category: 'romance' },
  { title: 'Vale Picante', description: 'Canjeable en el momento que vos elijas.', category: 'picante' },
  { title: 'Siesta ininterrumpida', description: 'Nadie molesta por al menos 1 hora.', category: 'relax' },
];