package com.charu.library_management_system.dto.requestDTO;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder public class BookSearchRequestDTO {
    private String searchTerm;

    private Long genreId;

    private Boolean availableOnly;

    private Boolean includeInactive;

    @Builder.Default
    private Integer page=0;

    @Builder.Default
    private Integer pageSize = 20;

    @Builder.Default
    private String sortBy = "createdAt";

    @Builder.Default
    private String sortDirection = "DESC";
}
