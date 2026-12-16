
const { Redis } = require('@upstash/redis');

const redis = Redis.fromEnv();
const PREFIX = 'cyra:catalog:';

function send(res, status, body) {
  return res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, x-cyra-secret'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const group = String(
    req.method === 'GET'
      ? req.query.group || ''
      : req.body?.group || ''
  ).trim();

  if (!group) {
    return send(res, 400, {
      success: false,
      message: 'Parameter group wajib diisi.'
    });
  }

  if (req.method === 'GET') {
    try {
      const data = await redis.get(PREFIX + group);

      return send(res, 200, {
        success: true,
        group,
        data: data || null
      });
    } catch (error) {
      return send(res, 500, {
        success: false,
        message: 'Gagal mengambil katalog.'
      });
    }
  }

  if (req.method === 'POST') {
    const secret = req.headers['x-cyra-secret'];

    if (
      !process.env.CYRA_CATALOG_SYNC_SECRET ||
      secret !== process.env.CYRA_CATALOG_SYNC_SECRET
    ) {
      return send(res, 401, {
        success: false,
        message: 'Akses ditolak.'
      });
    }

    try {
      const data = req.body?.data;

      if (data === undefined) {
        return send(res, 400, {
          success: false,
          message: 'Data katalog tidak ditemukan.'
        });
      }

      await redis.set(PREFIX + group, data);

      return send(res, 200, {
        success: true,
        message: 'Katalog berhasil disimpan.',
        group
      });
    } catch (error) {
      return send(res, 500, {
        success: false,
        message: 'Gagal menyimpan katalog.'
      });
    }
  }

  res.setHeader('Allow', 'GET, POST, OPTIONS');

  return send(res, 405, {
    success: false,
    message: 'Method tidak diizinkan.'
  });
};
  
