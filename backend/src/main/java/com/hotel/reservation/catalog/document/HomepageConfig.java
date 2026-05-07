package com.hotel.reservation.catalog.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Document(collection = "HomepageConfig")
public class HomepageConfig {

    @Id
    private String id;

    private List<ServiceCard> services;
    private List<StatItem> stats;
    private List<ArticleCard> articles;
    private List<ExperienceImage> experienceImages;
    private CtaBanner cta;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public List<ServiceCard> getServices() { return services; }
    public void setServices(List<ServiceCard> services) { this.services = services; }

    public List<StatItem> getStats() { return stats; }
    public void setStats(List<StatItem> stats) { this.stats = stats; }

    public List<ArticleCard> getArticles() { return articles; }
    public void setArticles(List<ArticleCard> articles) { this.articles = articles; }

    public List<ExperienceImage> getExperienceImages() { return experienceImages; }
    public void setExperienceImages(List<ExperienceImage> experienceImages) { this.experienceImages = experienceImages; }

    public CtaBanner getCta() { return cta; }
    public void setCta(CtaBanner cta) { this.cta = cta; }

    public static class ServiceCard {
        private String icon;
        private String nameVi;
        private String nameEn;
        private String descVi;
        private String descEn;
        private String gradient;
        private String border;
        private String iconBg;

        public String getIcon() { return icon; }
        public void setIcon(String icon) { this.icon = icon; }
        public String getNameVi() { return nameVi; }
        public void setNameVi(String nameVi) { this.nameVi = nameVi; }
        public String getNameEn() { return nameEn; }
        public void setNameEn(String nameEn) { this.nameEn = nameEn; }
        public String getDescVi() { return descVi; }
        public void setDescVi(String descVi) { this.descVi = descVi; }
        public String getDescEn() { return descEn; }
        public void setDescEn(String descEn) { this.descEn = descEn; }
        public String getGradient() { return gradient; }
        public void setGradient(String gradient) { this.gradient = gradient; }
        public String getBorder() { return border; }
        public void setBorder(String border) { this.border = border; }
        public String getIconBg() { return iconBg; }
        public void setIconBg(String iconBg) { this.iconBg = iconBg; }
    }

    public static class StatItem {
        private String value;
        private String labelVi;
        private String labelEn;

        public String getValue() { return value; }
        public void setValue(String value) { this.value = value; }
        public String getLabelVi() { return labelVi; }
        public void setLabelVi(String labelVi) { this.labelVi = labelVi; }
        public String getLabelEn() { return labelEn; }
        public void setLabelEn(String labelEn) { this.labelEn = labelEn; }
    }

    public static class ArticleCard {
        private String imageUrl;
        private String titleVi;
        private String titleEn;
        private String descVi;
        private String descEn;
        private String tag;

        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        public String getTitleVi() { return titleVi; }
        public void setTitleVi(String titleVi) { this.titleVi = titleVi; }
        public String getTitleEn() { return titleEn; }
        public void setTitleEn(String titleEn) { this.titleEn = titleEn; }
        public String getDescVi() { return descVi; }
        public void setDescVi(String descVi) { this.descVi = descVi; }
        public String getDescEn() { return descEn; }
        public void setDescEn(String descEn) { this.descEn = descEn; }
        public String getTag() { return tag; }
        public void setTag(String tag) { this.tag = tag; }
    }

    public static class ExperienceImage {
        private String imageUrl;
        private String labelVi;
        private String labelEn;
        private String size;

        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        public String getLabelVi() { return labelVi; }
        public void setLabelVi(String labelVi) { this.labelVi = labelVi; }
        public String getLabelEn() { return labelEn; }
        public void setLabelEn(String labelEn) { this.labelEn = labelEn; }
        public String getSize() { return size; }
        public void setSize(String size) { this.size = size; }
    }

    public static class CtaBanner {
        private String titleVi;
        private String titleEn;
        private String bodyVi;
        private String bodyEn;
        private String buttonVi;
        private String buttonEn;

        public String getTitleVi() { return titleVi; }
        public void setTitleVi(String titleVi) { this.titleVi = titleVi; }
        public String getTitleEn() { return titleEn; }
        public void setTitleEn(String titleEn) { this.titleEn = titleEn; }
        public String getBodyVi() { return bodyVi; }
        public void setBodyVi(String bodyVi) { this.bodyVi = bodyVi; }
        public String getBodyEn() { return bodyEn; }
        public void setBodyEn(String bodyEn) { this.bodyEn = bodyEn; }
        public String getButtonVi() { return buttonVi; }
        public void setButtonVi(String buttonVi) { this.buttonVi = buttonVi; }
        public String getButtonEn() { return buttonEn; }
        public void setButtonEn(String buttonEn) { this.buttonEn = buttonEn; }
    }
}
