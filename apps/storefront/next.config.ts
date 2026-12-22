import {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import {withPayload} from '@payloadcms/next/withPayload';

const withNextIntl = createNextIntlPlugin('./src/site/i18n/request.ts');

const nextConfig: NextConfig = {
    cacheComponents: true,
    images: {
        // This is necessary to display images from your local Vendure instance
        dangerouslyAllowLocalIP: true,
        remotePatterns: [
            {
                hostname: 'readonlydemo.vendure.io',
            },
            {
                hostname: 'demo.vendure.io'
            },
            {
                hostname: 'localhost'
            },
            // Production product images come from the shop's own domain. Read at build time.
            ...(process.env.NEXT_PUBLIC_SITE_URL
                ? [{hostname: new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname}]
                : []),
        ],
    }
};

export default withPayload(withNextIntl(nextConfig), {devBundleServerPackages: false});
