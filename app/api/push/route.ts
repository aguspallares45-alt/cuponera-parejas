import { NextResponse } from 'next/server';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void;
  sendNotification: (
    subscription: {
      endpoint: string;
      keys: {
        p256dh: string;
        auth: string;
      };
    },
    payload?: string
  ) => Promise<unknown>;
};

interface PushRequestBody {
  coupleId: string;
  excludeUserId: string;
  title: string;
  body: string;
  url?: string;
}

export async function POST(req: Request) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

    if (!publicKey || !privateKey) {
      return NextResponse.json({
        sent: 0,
        reason: 'Claves VAPID no configuradas todavía.',
      });
    }

    const payload = (await req.json()) as PushRequestBody;
    if (!payload.coupleId || !payload.excludeUserId || !payload.title) {
      return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data: subs, error } = await supabase.rpc('get_couple_push_subscriptions', {
      p_couple_id: payload.coupleId,
      p_exclude_user_id: payload.excludeUserId,
    });

    if (error || !subs || subs.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/',
    });

    let sentCount = 0;
    await Promise.all(
      subs.map(async (sub: { endpoint: string; p256dh: string; auth: string }) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            notificationPayload
          );
          sentCount++;
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
          }
        }
      })
    );

    return NextResponse.json({ sent: sentCount });
  } catch (err) {
    console.error('Error enviando Web Push:', err);
    return NextResponse.json({ error: 'Error interno al enviar push.' }, { status: 500 });
  }
}