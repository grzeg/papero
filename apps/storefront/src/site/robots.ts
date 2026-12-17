import type {MetadataRoute} from 'next';
import {buildCanonicalUrl} from '@/config/metadata';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/checkout', '/cart', '/order-confirmation']},
        sitemap: buildCanonicalUrl('/sitemap.xml'),
    };
}
