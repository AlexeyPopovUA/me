const DEFAULT_IMAGE_PROXY_ORIGIN_DOMAIN = "dqdoi2i9o4m2u.cloudfront.net";

/** Hostname labels (e.g. `abc123.cloudfront.net`). Used only when IMAGE_PROXY_ORIGIN_DOMAIN is set. */
const IMAGE_PROXY_ORIGIN_HOSTNAME =
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

/**
 * CloudFront domain of the Serverless Image Handler stack that `images.oleksiipopov.com` proxies to.
 * Override with env `IMAGE_PROXY_ORIGIN_DOMAIN` when that distribution is recreated (defaults unchanged when unset).
 */
function imageProxyOriginDomain(): string {
    const fromEnv = process.env.IMAGE_PROXY_ORIGIN_DOMAIN?.trim();
    const value = fromEnv || DEFAULT_IMAGE_PROXY_ORIGIN_DOMAIN;
    if (fromEnv && !IMAGE_PROXY_ORIGIN_HOSTNAME.test(value)) {
        throw new Error(
            `IMAGE_PROXY_ORIGIN_DOMAIN must look like a hostname (got ${JSON.stringify(fromEnv)})`
        );
    }
    return value;
}

export default {
    COMMON: {
        project: "me",
        region: process.env?.AWS_DEPLOYMENT_REGION || "",
        account: process.env?.AWS_ACCOUNT || "",
        defaultEnvironment: process.env?.DEFAULT_BRANCH || "main"
    },
    HOSTING: {
        hostedZoneID: process.env?.HOSTED_ZONE_ID || "",
        hostedZoneName: "oleksiipopov.com",
        staticDomainName: "oleksiipopov.com",
        oldBlogStaticDomainName: "blog.oleksiipopov.com",
        serviceDomainName: "service.oleksiipopov.com",
        imageProxyDomainName: "images.oleksiipopov.com",
        imageProxyOriginDomain: imageProxyOriginDomain(),
        imageProxyOriginalsPath: "originals",
        imageProxyRobotsTXTPath: "robots.txt",
        imageBucketName: "serverless-image-handler-image-source",
        imageBucketRegion: "us-east-1",
    }
};
