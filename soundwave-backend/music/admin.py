# music/admin.py

from django.contrib import admin
from .models import (
    ArtistProfile,
    Track,
    Playlist,
    Like,
    Comment,
    Follow,
    TrackPlay,
    Repost,
)


@admin.register(ArtistProfile)
class ArtistProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "display_name", "location")
    search_fields = ("user__username", "display_name", "location")


@admin.register(Track)
class TrackAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "owner",
        "genre",
        "is_public",
        "duration_seconds",
        "created_at",
    )
    list_filter = ("is_public", "genre", "created_at")
    search_fields = ("title", "owner__username", "genre")
    autocomplete_fields = ("owner",)


@admin.register(Playlist)
class PlaylistAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "is_public", "is_featured", "created_at")
    list_filter = ("is_public", "is_featured", "created_at")
    search_fields = ("name", "owner__username")
    autocomplete_fields = ("owner",)
    # simple M2M UI
    filter_horizontal = ("tracks",)


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ("user", "track", "created_at")
    search_fields = ("user__username", "track__title")
    autocomplete_fields = ("user", "track")


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("user", "track", "created_at")
    search_fields = ("user__username", "track__title", "text")
    autocomplete_fields = ("user", "track")


@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = ("follower", "following", "created_at")
    search_fields = ("follower__username", "following__username")
    autocomplete_fields = ("follower", "following")


@admin.register(TrackPlay)
class TrackPlayAdmin(admin.ModelAdmin):
    list_display = ("user", "track", "played_at", "source")
    list_filter = ("source", "played_at")
    search_fields = ("user__username", "track__title")
    autocomplete_fields = ("user", "track")


@admin.register(Repost)
class RepostAdmin(admin.ModelAdmin):
    list_display = ("user", "track", "playlist", "created_at")
    search_fields = ("user__username", "track__title", "playlist__name")
    autocomplete_fields = ("user", "track", "playlist")
