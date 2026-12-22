/* eslint-disable no-console */
/* eslint-disable import/no-extraneous-dependencies */

import * as ejs from 'ejs';
import * as fs from 'fs';
import * as path from 'path';

import MarkdownIt from 'markdown-it';
import * as katex from 'katex';
import highlightJs from 'highlight.js';
import mdFootnote from 'markdown-it-footnote';
import mdTex from 'markdown-it-texmath';
import mdAnchor from 'markdown-it-anchor';
import mdTableOfContents from 'markdown-it-table-of-contents';
import mdContainer from 'markdown-it-container';
import mdInlineComment from 'markdown-it-inline-comments';
import mdLazyImage from 'markdown-it-image-lazy-loading';
import mdMermaid from 'markdown-it-mermaid';

import PagePublisher from './PagePublisher';
import ArticleMetaInfo from './classes/ArticleMetaInfo';
import Article from './classes/Article';
import ArticleModel from './models/ArticleModel';

/**
 * A folder of markdown posts and where its pages are published.
 */
export interface Collection {
  // Directory containing the markdown files.
  origin: string;

  // Directory the HTML pages are written to.
  dist: string;

  // URL path the pages are served under, e.g. `/article`.
  urlPath: string;

  // Where the button at the bottom of a post leads.
  listHref: string;
}

class ArticlePublisher {
  // Posts listed under Writing.
  static ARTICLES: Collection = {
    origin: path.join(__dirname, '../_articles'),
    dist: path.join(__dirname, '../app/public/article'),
    urlPath: '/article',
    listHref: '/articles.html',
  };

  // Updates shown on the homepage (Now).
  static NOW: Collection = {
    origin: path.join(__dirname, '../_now'),
    dist: path.join(__dirname, '../app/public/now'),
    urlPath: '/now',
    listHref: '/',
  };

  // A path of the article template file.
  static ARTICLE_TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/article.ejs'));

  static IGNORED_FILES: string[] = ['.DS_Store'];

  static md: MarkdownIt = new MarkdownIt({
    html: false,
    xhtmlOut: false,
    breaks: false,
    langPrefix: 'language-',
    linkify: true,
    typographer: true,
    quotes: '“”‘’',
    highlight: (str, language) => {
      if (language && highlightJs.getLanguage(language)) {
        return `<pre class="hljs"><code>${highlightJs.highlight(str, { language }).value}</code></pre>`;
      }
      return `<pre class="hljs"><code>${ArticlePublisher.md.utils.escapeHtml(str)}</code></pre>`;
    },
  }).use(mdFootnote)
    .use(mdInlineComment)
    .use(mdMermaid)
    .use(mdTex.use(katex), {
      delimiters: 'gitlab',
    })
    .use(mdAnchor)
    .use(mdTableOfContents, {
      includeLevel: [1, 2, 3],
    })
    .use(mdContainer, 'toggle', {
      validate(params) {
        return params.trim().match(/^toggle\((.*)\)$/);
      },
      render(tokens, idx) {
        const content = tokens[idx].info.trim().match(/^toggle\((.*)\)$/);
        if (tokens[idx].nesting === 1) {
          return `<details><summary>${ArticlePublisher.md.utils.escapeHtml(content[1])}</summary>\n`;
        }
        return '</details>\n';
      },
    })
    .use(mdLazyImage, {
      decoding: true,
      image_size: true,
      base_path: path.join(__dirname, '../images/'),
    });

  /**
   * Extracts content excluding front matter block.
   *
   * # Example
   *
   * ```js
   * const text = '---\nid: 0\ntitle: "Lorem ipsum"\n---\nSed sit amet arcu a diam tincidunt porta';
   * console.log(extractContent(text)); // 'Sed sit amet arcu a diam tincidunt porta'
   * ```
   *
   * @param text - Any text containing front matter block.
   */
  private static extractContent(text: string): string {
    return text.replace(/(-{3})([\s\S]+?)(\1)/, '');
  }

  /**
   * Returns an article in article directory as object by filename.
   *
   * @param filename - An article filename.
   * @param collection - The folder the file is in. Defaults to `_articles`.
   */
  public static getArticleByFilename(filename: string, collection: Collection = this.ARTICLES) {
    const mdContent = String(fs.readFileSync(`${collection.origin}/${filename}`));
    const mdContentWithToc = `::: toggle(Table of Contents)\n[[toc]]\n:::\n${mdContent}`;
    const htmlContent: string = this.md.render(this.extractContent(mdContentWithToc));
    const htmlBody: string = this.md.render(this.extractContent(mdContent));
    const metaInfo: ArticleMetaInfo = this.extractMetaInfo(String(mdContent));

    return new Article({
      id: metaInfo.getId(),
      title: metaInfo.getTitle(),
      subtitle: metaInfo.getSubtitle(),
      date: metaInfo.getDate(),
      tags: metaInfo.getTags(),
      content: htmlContent,
      body: htmlBody,
    });
  }

  /**
   * Extracts an article meta information in front matter block from text.
   *
   * ```js
   * const text = '---\nid: 0\ntitle: "Lorem ipsum"\n---\nSed sit amet arcu a diam tincidunt porta';
   * const metaInfo = extractMetaInfo(text);
   *
   * console.log(metaInfo.getId()); // 0
   * console.log(metaInfo.getTitle()); // 'Lorem ipsum'
   * ```
   *
   * @param text - Any text containing front matter block.
   */
  public static extractMetaInfo(text: string): ArticleMetaInfo {
    const metaInfo: ArticleMetaInfo = new ArticleMetaInfo();
    const metaInfoLines: string[] = text.match(/(-{3})([\s\S]+?)(\1)/)[2]
      .match(/[^\r\n]+/g);

    if (!metaInfoLines) {
      return null;
    }

    metaInfoLines.forEach((metaInfoLine: string) => {
      const kvp: string[] = metaInfoLine.match(/(.+?):(.+)/);

      if (kvp) {
        const key: string = kvp[1].replace(/\s/g, '');
        const value: string = kvp[2].replace(/['"]/g, '').trim();

        metaInfo.setProp(key, value);
      }
    });

    return metaInfo;
  }

  /**
   * Returns every post in a collection, sorted by ID ascending.
   */
  public static getAllArticles(collection: Collection = this.ARTICLES): ArticleModel[] {
    return fs.readdirSync(collection.origin)
      .filter((file) => !this.IGNORED_FILES.includes(file))
      .map((file) => ArticlePublisher.getArticleByFilename(file, collection).getArticle())
      .sort((a, b) => a.id - b.id);
  }

  /**
   * Returns the posts in `_now`, newest first.
   */
  public static getNowArticles(): ArticleModel[] {
    return this.getAllArticles(this.NOW).reverse();
  }

  /**
   * Converts markdown files in a collection to HTML files.
   *
   * @param id - A specific article ID. If not given, publishes all of them.
   * @param collection - Which folder to publish. Defaults to `_articles`.
   */
  public static publishArticles(id?: number, collection: Collection = this.ARTICLES) {
    const articles: ArticleModel[] = this.getAllArticles(collection);

    if (!fs.existsSync(collection.dist)) {
      fs.mkdirSync(collection.dist, { recursive: true });
    }

    articles.forEach((article: ArticleModel, index: number) => {
      if (id !== undefined && article.id !== id) {
        return;
      }

      fs.writeFileSync(
        `${collection.dist}/${article.id}.html`,
        ejs.render(String(this.ARTICLE_TEMPLATE), {
          article,
          nextArticle: articles[index + 1],
          prevArticle: articles[index - 1],
          urlPath: collection.urlPath,
          listHref: collection.listHref,
        }),
      );

      console.log(`* ${article.id}: ${article.title}`);
    });

    if (collection === this.NOW) {
      PagePublisher.publishIndex([...articles].reverse());
    } else {
      PagePublisher.publishArticles(articles);
    }
  }
}

export default ArticlePublisher;
