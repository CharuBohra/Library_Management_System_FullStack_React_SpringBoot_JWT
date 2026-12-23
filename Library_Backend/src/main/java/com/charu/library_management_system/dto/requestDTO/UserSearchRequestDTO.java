package com.charu.library_management_system.dto.requestDTO;

import com.charu.library_management_system.enums.UserRole;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.*;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserSearchRequestDTO {

    private String searchTerm;

    private UserRole role;

    @Builder.Default
    @Min(0)
    private Integer page=0;

    @Builder.Default
    @Min(1)
    @Max(50)
    private Integer size=20;

    @Builder.Default
    private String sortBy = "createdAt";

    @Builder.Default
    private String sortDirection = "DESC";
}
