import * as ejs from 'ejs';
import * as fs from 'fs';
import * as path from 'path';
import ArticleModel from './models/ArticleModel';
import WorkModel from './models/WorkModel';

class PagePublisher {
  public static publishPage(page: string) {
    switch (page) {
      case 'contact':
        PagePublisher.publishContact();
        break;
      default:
        PagePublisher.publishIndex();
    }
  }

  /**
   * Builds `index` page template file.
   */
  public static publishIndex() {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/index.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/index.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE)));
  }

  /**
   * Builds `articles` page template file.
   */
  public static publishArticles(articles: ArticleModel[]) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/articles.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/articles.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), {
      articles, title: 'Articles', urlPath: '/article', showIntro: true,
    }));
  }

  /**
   * Builds the `now` page, listing the posts in `_now`.
   */
  public static publishNow(articles: ArticleModel[]) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/articles.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/now.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), {
      articles, title: 'Now', urlPath: '/now', showIntro: false,
    }));
  }

  /**
   * Builds `works` page template file.
   */
  public static publishWorks(works: WorkModel[]) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/works.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/works.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), { works }));
  }

  /**
   * Builds `contact` page template file.
   */
  public static publishContact() {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/contact.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/contact.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE)));
  }
}

export default PagePublisher;
