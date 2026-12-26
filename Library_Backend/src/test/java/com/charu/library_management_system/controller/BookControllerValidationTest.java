package com.charu.library_management_system.controller;

import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.BookService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;


@WebMvcTest(BookController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class BookControllerValidationTest {

    // A book that passes every rule in BookDTO. Each invalid test breaks ONE field of this.
    private static final String VALID_BOOK_JSON = """
            {
              "isbn": "9780132350884",
              "title": "Clean Code",
              "author": "Robert C. Martin",
              "genreId": 1,
              "totalCopies": 3,
              "pages": 464,
              "price": 499.00
            }
            """;

    @MockitoBean
    BookService bookService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_validBody_returns201() throws Exception{
        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(VALID_BOOK_JSON))
                .andExpect(status().isCreated());
        verify(bookService).createBook(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_blankTitle_returns400() throws Exception{
        String json = VALID_BOOK_JSON.replace("\"title\": \"Clean Code\"" ," \"title\" :\"\" ");
        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("title")));
        verify(bookService,never()).createBook(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_missingGenreId_returns400() throws Exception{
        String json = VALID_BOOK_JSON.replace("\"genreId\": 1," ,"");
        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect((status().isBadRequest()))
                .andExpect(jsonPath("$.message").value(containsString("genreId")));
        verify(bookService,never()).createBook(any());
    }
    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_zeroPages_returns400() throws Exception{
        String json = VALID_BOOK_JSON.replace("\"pages\": 464" ,"\"pages\":0");
        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("pages")));
        verify(bookService,never()).createBook(any());
    }
    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_negative_returns400() throws Exception{
        String json = VALID_BOOK_JSON.replace("\"price\": 499.00" ,"\"price\":-1");
        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("price")));
        verify(bookService,never()).createBook(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createBook_malformedJson_returns400() throws Exception {
        String brokenJson = "{ \"title\": ";   // stops halfway: not valid JSON

        mockMvc.perform(post("/api/books").contentType(MediaType.APPLICATION_JSON).content(brokenJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("invalid JSON")));

        verify(bookService, never()).createBook(any());
    }

}
