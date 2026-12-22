import ArticleMetaInfoModel from './ArticleMetaInfoModel';

interface ArticleModel extends ArticleMetaInfoModel {
  content: string;

  // Rendered body without the table of contents, for embedding in other pages.
  body?: string;
}

export default ArticleModel;
