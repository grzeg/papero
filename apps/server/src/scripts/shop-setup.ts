import { bootstrapWorker } from '@vendure/core';

import { config } from '../vendure-config';
import { ensureShopBase } from './shop-base';

/** Run once on a new database, before stripe:setup and shipping:setup. */
async function setupShop() {
    const { app } = await bootstrapWorker(config);
    try {
        await ensureShopBase(app);
        console.log('Country, tax zone, VAT rate and PLN channel are set.');
    } finally {
        await app.close();
    }
}

setupShop().then(
    () => process.exit(0),
    error => {
        console.error(error);
        process.exit(1);
    },
);
